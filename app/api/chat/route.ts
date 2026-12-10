import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { analyze, progressSummary, saveState } from "@/lib/engine";
import { PROFESSOR_PERSONA, aiAvailable, professorStream } from "@/lib/ai";
import { loadState } from "@/lib/engine";

export const maxDuration = 120;

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { message, reset } = await req.json();
  if (reset) { st.chat = []; await saveState(session.uid, st); return NextResponse.json({ ok: true }); }
  if (!message || typeof message !== "string") return NextResponse.json({ error: "Empty message" }, { status: 400 });
  if (!aiAvailable()) return NextResponse.json({ error: "AI is not configured on this deployment." }, { status: 503 });

  const an = analyze(st, await questionMap());
  const system = `${PROFESSOR_PERSONA}

You are chatting inside the student's personal INBDE tutor app. You know their progress:
${progressSummary(st, an)}

When asked to quiz: ask ONE question at a time (INBDE style, often with a short patient box), wait for the answer, then explain why the right answer is right and why each wrong option is wrong. Use markdown tables where useful. Keep replies focused.`;
  st.chat.push({ role: "user", content: message.slice(0, 4000), at: Date.now() });
  await saveState(session.uid, st);
  const history = st.chat.slice(-20).map((m) => ({ role: m.role, content: m.content }));

  const result = professorStream(system, history);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let full = "";
      try {
        for await (const chunk of result.textStream) {
          full += chunk;
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (e) {
        const msg = "\n\n_(The professor was interrupted. Try again.)_";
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
