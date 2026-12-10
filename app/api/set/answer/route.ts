import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { recordAnswer, saveState } from "@/lib/engine";

const EXAM_MODES = ["diagnostic", "checkpoint", "mock"];

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const { setId, qid, ch, ms, cf } = await req.json();
  const set = st.sets[setId];
  if (!set || set.completedAt) return NextResponse.json({ error: "Set not found or already finished" }, { status: 404 });
  const qmap = await questionMap();
  const q = qmap[qid];
  if (!q || !set.qids.includes(qid)) return NextResponse.json({ error: "Question not in set" }, { status: 400 });

  if (EXAM_MODES.includes(set.mode)) {
    // exam modes: allow changing answers until submit; graded at completion
    set.answers[qid] = { ch: Number(ch), ms: Number(ms) || 0, cf };
    await saveState(session.uid, st);
    return NextResponse.json({ ok: true });
  }
  const correct = recordAnswer(st, set, q, Number(ch), Number(ms) || 0, cf);
  await saveState(session.uid, st);
  return NextResponse.json({ ok: true, correct, answer: q.answer });
}
