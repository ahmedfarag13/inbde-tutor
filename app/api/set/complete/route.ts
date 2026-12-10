import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { analyze, completeSet, currentTopic, missedInSet, progressSummary, recordAnswer, saveState, MASTERY_PCT } from "@/lib/engine";
import { professorText } from "@/lib/ai";
import { CC_BY_ID, FK_BY_ID, TOPIC_BY_ID } from "@/lib/blueprint";

export const maxDuration = 120;

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { setId } = await req.json();
  const set = st.sets[setId];
  if (!set) return NextResponse.json({ error: "Set not found" }, { status: 404 });
  if (set.completedAt) return NextResponse.json({ id: set.id });
  const qmap = await questionMap();

  // exam modes: answers were buffered; record them now as attempts
  if (["diagnostic", "checkpoint", "mock"].includes(set.mode)) {
    const buffered = { ...set.answers };
    set.answers = {};
    for (const id of set.qids) {
      const a = buffered[id];
      if (a && qmap[id]) recordAnswer(st, set, qmap[id], a.ch, a.ms, a.cf);
    }
  }
  const result = completeSet(st, set, qmap);

  // Professor's written review for the bigger sets
  if (["diagnostic", "checkpoint", "mock", "lesson"].includes(set.mode)) {
    const an = analyze(st, qmap);
    const missed = missedInSet(set, qmap).slice(0, 25);
    const area = (rec: Record<string, { n: number; c: number }>, names: Record<string, { name: string }>) =>
      Object.entries(rec).map(([k, v]) => `${k} ${names[k]?.name ?? ""}: ${v.c}/${v.n}`).join("; ");
    const topicLine = Object.entries(result.byTopic).map(([k, v]) => `${TOPIC_BY_ID[k]?.name}: ${v.c}/${v.n}`).join("; ");
    const missedLines = missed.map((q) => `- [${TOPIC_BY_ID[q.topic]?.name}, ${q.skill}] ${q.stem.slice(0, 160)} | correct: ${q.options[q.answer]} | chose: ${set.answers[q.id]?.ch >= 0 ? q.options[set.answers[q.id].ch] : "no answer"}`).join("\n");
    const kind = set.mode === "lesson" ? `lesson quiz on ${TOPIC_BY_ID[set.topic || ""]?.name} (mastery bar ${MASTERY_PCT}%: ${result.pct >= MASTERY_PCT ? "PASSED" : "NOT YET"})` : set.mode === "diagnostic" ? "Day 1 diagnostic exam" : set.mode === "checkpoint" ? "weekly checkpoint exam" : "full mock exam";
    const prompt = `Write the professor's review of this ${kind}. Score ${result.correct}/${result.total} (${result.pct}%).
By Foundation Knowledge area: ${area(result.byFk, FK_BY_ID)}
By clinical content area: ${area(result.byCc, CC_BY_ID)}
By topic: ${topicLine}
Missed items:
${missedLines || "(none)"}

Overall progress:
${progressSummary(st, an)}

Format in markdown, under 350 words:
## Verdict (2-3 blunt sentences${set.mode === "diagnostic" ? ", describing the starting Readiness Map" : ""})
## What you mastered
## What you missed and why (group misses by underlying concept; name the exact term they needed)
## Fix it (a short "X vs Y" table or a mnemonic for the biggest gap)
## What comes next (exact next steps in this app${set.mode === "lesson" && result.pct < MASTERY_PCT ? "; they must retake this topic quiz before moving on" : `; next topic is ${TOPIC_BY_ID[currentTopic(st) || ""]?.name ?? "exam-mode drilling"}`})`;
    const review = await professorText(prompt, 1500);
    result.review = review || undefined;
  }
  await saveState(session.uid, st);
  return NextResponse.json({ id: set.id, pct: result.pct });
}
