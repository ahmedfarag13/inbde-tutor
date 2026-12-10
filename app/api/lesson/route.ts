import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { TOPIC_BY_ID } from "@/lib/blueprint";
import { kvGet, kvSet } from "@/lib/store";
import { professorText } from "@/lib/ai";
import { saveState, today, touchDay } from "@/lib/engine";

export const maxDuration = 120;

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { topic, viewed, regenerate } = await req.json();
  const t = TOPIC_BY_ID[topic];
  if (!t) return NextResponse.json({ error: "Unknown topic" }, { status: 400 });

  if (viewed) {
    const day = touchDay(st, today(st));
    day.steps.lesson = true;
    day.topic = topic;
    await saveState(session.uid, st);
    return NextResponse.json({ ok: true });
  }

  const key = `lesson-${topic}`;
  if (!regenerate) {
    const cached = await kvGet<{ md: string }>(key);
    if (cached) return NextResponse.json(cached);
  }
  const prompt = `Teach today's lesson: **${t.name}** (INBDE; ${t.fk.join("/")}, clinical content: ${t.cc}).
Must-cover high-yield points (verify each; correct anything outdated):
${t.keyPoints.map((k) => "- " + k).join("\n")}

Write a concise professor-style lesson in markdown (about 900-1200 words):
# ${t.name}
## Why this matters on the INBDE (2-3 sentences, how it shows up in cases)
## Core concepts (build step by step from first principles)
## High-yield table (at least one markdown table; use "X vs Y" comparisons)
## Mnemonics (1-3 memorable ones)
## Clinical vignette (a short patient case with the reasoning walked through)
## Exact terms to know (bullet list of term → one-line definition; the student tends to lose exact terminology under pressure)
## Traps the exam sets (3-5 bullets)
End with a one-line "Now prove it: take the quiz. 80% to move on."`;
  const text = await professorText(prompt, 4000);
  if (!text) return NextResponse.json({ error: "The professor could not write the lesson right now." }, { status: 503 });
  const out = { md: text, at: Date.now() };
  await kvSet(key, out);
  return NextResponse.json(out);
}
