import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { analyze, progressSummary, saveState } from "@/lib/engine";
import { PROFESSOR_PERSONA, aiAvailable, friendlyAiError, professorStream } from "@/lib/ai";
import { loadState } from "@/lib/engine";

export const maxDuration = 120;

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { message, reset, voice } = await req.json();
  if (reset) { st.chat = []; await saveState(session.uid, st); return NextResponse.json({ ok: true }); }
  if (!message || typeof message !== "string") return NextResponse.json({ error: "Empty message" }, { status: 400 });
  if (!aiAvailable()) return NextResponse.json({ error: "AI is not configured on this deployment." }, { status: 503 });

  const an = analyze(st, await questionMap());
  const system = `${PROFESSOR_PERSONA}

You are chatting inside the student's personal INBDE tutor app. You know their progress:
${progressSummary(st, an)}

When asked to quiz: ask ONE question at a time (INBDE style, often with a short patient box), wait for the answer, then explain why the right answer is right and why each wrong option is wrong. Use markdown tables where useful. Keep replies focused.${voice ? `

VOICE MODE: this is a live spoken conversation. Your reply is read aloud by text-to-speech and the student answers by speaking.
- Talk like a professor in an oral exam or office hours: warm, direct, natural sentences. No markdown, no tables, no bullet lists, no emojis, no headings.
- Keep each turn short: 2-5 sentences, then hand the turn back with a question.
- For quiz items: give the stem (with a brief patient scenario when useful), then read 4 options as "A, ... B, ... C, ... D, ...". Accept the letter or the answer in words. Speech-to-text may mishear terms; interpret charitably (e.g. "ranular" = ranula).
- After each answer: say right or wrong first, the one-line reason, and why the trap option is wrong; then ask the next question. Insist on exact terminology when the student is vague, and ask them to restate it precisely.
- Every 5 questions, give a one-sentence score and what to fix.
- Spell out abbreviations the first time (say "clinical attachment level" before "C A L"). Write numbers so they read well aloud.
- If they say "repeat", repeat the last question. If "slower" or "explain more", go deeper with a simpler example.` : ""}`;
  st.chat.push({ role: "user", content: (voice ? "🎙 " : "") + message.slice(0, 4000), at: Date.now() });
  await saveState(session.uid, st);
  const history = st.chat.slice(-20).map((m) => ({ role: m.role, content: m.content }));

  const result = professorStream(system, history, !!voice);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let full = "";
      try {
        for await (const part of result.fullStream) {
          if (part.type === "text-delta") {
            full += part.text;
            controller.enqueue(encoder.encode(part.text));
          } else if (part.type === "error") {
            throw part.error;
          }
        }
      } catch (e) {
        const msg = `\n\n_(${friendlyAiError(e)})_`;
        full += msg;
        controller.enqueue(encoder.encode(msg));
        console.error(e);
      }
      controller.close();
      const fresh = await loadState(session.uid);
      fresh.chat.push({ role: "assistant", content: full, at: Date.now() });
      await saveState(session.uid, fresh);
    },
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
