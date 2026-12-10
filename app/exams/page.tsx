import Link from "next/link";
import { pageCtx } from "@/lib/ctx";
import { buildPlan } from "@/lib/engine";
import { allQuestions } from "@/lib/questions";
import { EXAM_FACTS } from "@/lib/blueprint";
import { fmtDate } from "@/lib/dates";
import StartButton from "@/components/StartButton";

export default async function Exams() {
  const { st } = await pageCtx();
  const plan = buildPlan(st);
  const bankSize = (await allQuestions()).length;
  const sets = Object.values(st.sets).filter((s) => ["diagnostic", "checkpoint", "mock"].includes(s.mode)).sort((a, b) => b.startedAt - a.startedAt);
  const open = (m: string) => sets.find((s) => s.mode === m && !s.completedAt);
  const diagDone = sets.some((s) => s.mode === "diagnostic" && s.completedAt);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Timed exams</h1>
      <div className="card text-sm">
        <p className="font-semibold">The real INBDE</p>
        <p className="muted mt-1">{EXAM_FACTS.totalItems} items over 2 days. Day 1: three 100-item standalone sections + one 60-item case section. Day 2: two 70-item case sections. 105 minutes per section, pass = scale score {EXAM_FACTS.passScale}. Source: {EXAM_FACTS.source}.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card">
          <h3 className="font-semibold">Diagnostic</h3>
          <p className="muted mt-1 text-sm">About 64 items covering every area. Sets your starting Readiness Map.</p>
          <div className="mt-3">{diagDone ? <span className="chip bg-good text-white">Done</span> : <StartButton mode="diagnostic">{open("diagnostic") ? "Resume" : "Start"}</StartButton>}</div>
        </div>
        <div className="card">
          <h3 className="font-semibold">Weekly checkpoint</h3>
          <p className="muted mt-1 text-sm">50 mixed items, timed at 63 s/item, weighted by the FK blueprint, followed by the professor&apos;s written review of your week.</p>
          <div className="mt-3"><StartButton mode="checkpoint">{open("checkpoint") ? "Resume" : "Start checkpoint"}</StartButton></div>
        </div>
        <div className="card">
          <h3 className="font-semibold">Mock exam</h3>
          <p className="muted mt-1 text-sm">Exam-format block: 100 standalone + 60 case items in 3 h 30 min (two real sections). Once the bank passes 360 items you can run a full Day 1 (360 items, 7 h). Scheduled: {plan.mockDates.map((d) => fmtDate(d)).join(", ") || "in the final phase"}.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <StartButton mode="mock">{open("mock") ? "Resume mock" : "Start mock (160 Q)"}</StartButton>
            {bankSize >= 360 && <StartButton mode="mock" full className="btn-ghost">Full Day 1 (360 Q)</StartButton>}
          </div>
        </div>
      </div>
      <div className="card">
        <h3 className="mb-3 font-semibold">History</h3>
        {sets.length ? (
          <ul className="divide-y divide-black/5 text-sm dark:divide-white/10">
            {sets.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2">
                <span className="w-28 shrink-0">{new Date(s.startedAt).toLocaleDateString()}</span>
                <span className="flex-1">{s.label}</span>
                {s.completedAt ? <Link className="font-semibold text-brand" href={`/results/${s.id}`}>{s.result?.pct}% →</Link> : <Link className="text-warn" href={`/quiz/${s.id}`}>In progress →</Link>}
              </li>
            ))}
          </ul>
        ) : <p className="muted text-sm">No timed exams yet.</p>}
      </div>
    </div>
  );
}
