import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { TOPIC_BY_ID } from "@/lib/blueprint";
import { diffDays } from "@/lib/dates";
import { allQuestions } from "@/lib/questions";
import { generateQuestions } from "@/lib/generate";
import { aiAvailable } from "@/lib/ai";
import {
  SECONDS_PER_ITEM, buildDiagnostic, buildMixed, buildTopicQuiz, buildWarmup, isCase, newSet, openSet, saveState, today,
} from "@/lib/engine";
import type { Mode } from "@/lib/types";

export const maxDuration = 300;

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { mode, topic, full } = (await req.json()) as { mode: Mode; topic?: string; full?: boolean };
  const t = today(st);

  // resume an unfinished set of the same kind
  const open = openSet(st, mode, topic);
  if (open && mode !== "practice" && mode !== "review") return NextResponse.json({ id: open.id });

  let all = await allQuestions();
  let qids: string[] = [];
  let timeLimitSec: number | undefined;
  let label = "";

  switch (mode) {
    case "diagnostic":
      qids = buildDiagnostic(all);
      timeLimitSec = qids.length * SECONDS_PER_ITEM;
      label = "Day 1 diagnostic";
      break;
    case "warmup":
    case "catchup": {
      const catchUp = mode === "catchup" || (st.lastActive ? diffDays(st.lastActive, t) > 1 : false);
      qids = buildWarmup(st, all, t, catchUp);
      label = catchUp ? "Catch-up recall" : "Warm-up recall";
      if (!qids.length) return NextResponse.json({ empty: true });
      break;
    }
    case "lesson": {
      if (!topic || !TOPIC_BY_ID[topic]) return NextResponse.json({ error: "Unknown topic" }, { status: 400 });
      // make sure there are enough fresh items for a 20-question lesson quiz
      const have = all.filter((q) => q.topic === topic).length;
      const attemptsOnTopic = st.topicScores[topic]?.length || 0;
      const want = 20 + attemptsOnTopic * 8;
      if (have < want && aiAvailable()) {
        await generateQuestions(topic, Math.min(12, want - have));
        all = await allQuestions();
      }
      qids = buildTopicQuiz(st, all, topic, 20);
      label = `Lesson quiz: ${TOPIC_BY_ID[topic].name}`;
      break;
    }
    case "practice":
      if (!topic || !TOPIC_BY_ID[topic]) return NextResponse.json({ error: "Unknown topic" }, { status: 400 });
      qids = buildTopicQuiz(st, all, topic, 15);
      label = `Drill: ${TOPIC_BY_ID[topic].name}`;
      break;
    case "review": {
      const qset = new Set(all.map((q) => q.id));
      const due = Object.entries(st.srs).filter(([id]) => qset.has(id)).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([id]) => id);
      qids = due.slice(0, 25);
      label = "Missed-question review";
      if (!qids.length) return NextResponse.json({ empty: true });
      break;
    }
    case "checkpoint":
      qids = buildMixed(st, all, 50, { onlyCovered: true, caseShare: 0.3 });
      timeLimitSec = qids.length * SECONDS_PER_ITEM;
      label = "Weekly checkpoint";
      break;
    case "mock": {
      const n = full && all.length >= 360 ? 360 : 160;
      const caseN = full && all.length >= 360 ? 60 : 60;
      qids = buildMixed(st, all, n, { preferUnseen: true, caseShare: caseN / n });
      timeLimitSec = n === 360 ? 4 * 105 * 60 : 2 * 105 * 60;
      const mocks = Object.values(st.sets).filter((s) => s.mode === "mock").length;
      label = `Mock exam ${mocks + 1} (${n === 360 ? "full Day 1: 300 standalone + 60 case" : "100 standalone + 60 case"})`;
      break;
    }
    default:
      return NextResponse.json({ error: "Unknown mode" }, { status: 400 });
  }

  if (!qids.length) return NextResponse.json({ error: "Not enough questions for this set yet." }, { status: 400 });
  const set = newSet(st, mode, qids, { topic, timeLimitSec, label });
  await saveState(session.uid, st);
  return NextResponse.json({ id: set.id, cases: qids.filter((id) => all.find((q) => q.id === id && isCase(q))).length });
}
