import Link from "next/link";
import { pageCtx } from "@/lib/ctx";
import { PHASES, TOPICS, TOPIC_BY_ID } from "@/lib/blueprint";
import { buildPlan, today } from "@/lib/engine";
import { fmtDate } from "@/lib/dates";

const KIND_STYLE: Record<string, string> = {
  diagnostic: "bg-brand text-white", study: "bg-brand-soft text-brand dark:bg-[#1c3438] dark:text-[#7cc4c9]", checkpoint: "bg-warn text-white",
  mock: "bg-bad text-white", drill: "bg-ink text-white dark:bg-white dark:text-ink", final: "bg-good text-white", exam: "bg-good text-white",
};

export default async function PlanPage() {
  const { st } = await pageCtx();
  const p = st.profile!;
  const plan = buildPlan(st);
  const t = today(st);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-2xl font-bold">Your study plan</h1>
          <p className="muted text-sm">Target exam {fmtDate(p.examDate, { month: "long", day: "numeric", year: "numeric" })}{p.examBooked ? " (booked)" : " (not booked)"} · {p.hoursPerDay} h/day · {plan.daysLeft} days left · {plan.perDay} topic{plan.perDay > 1 ? "s" : ""}/day</p>
        </div>
        <Link href="/settings" className="btn-ghost ml-auto">Change date / hours</Link>
      </div>

      <div className={`card border-l-4 ${plan.onTrack ? "!border-l-good" : "!border-l-warn"}`}>
        {plan.onTrack ? (
          <p className="text-sm"><strong>On track.</strong> Every remaining topic fits before your target, with {plan.mockDates.length} mocks and drilling days. The plan updates itself every day: a topic stays on the plan until you hit 80% on it, and missed days push the schedule.</p>
        ) : (
          <p className="text-sm"><strong>Not on track for {fmtDate(p.examDate)}.</strong> {plan.unscheduled.length ? `${plan.unscheduled.length} topics don't fit` : "The pace needed is above what 4 h/day sustains"}. At your pace I project you'll be exam-ready around <strong>{fmtDate(plan.recommendedExam, { month: "long", day: "numeric", year: "numeric" })}</strong>. Don&apos;t book before your mock scores say so. I&apos;ll tell you when.</p>
        )}
      </div>

      <div className="card">
        <h3 className="mb-3 font-semibold">Day by day</h3>
        <ol className="space-y-1.5">
          {plan.days.map((d) => (
            <li key={d.date} className={`flex flex-wrap items-center gap-3 rounded-lg px-2 py-1.5 text-sm ${d.date === t ? "bg-brand-soft/60 dark:bg-[#1c3438]/60" : ""}`}>
              <span className="w-28 shrink-0 tabular-nums">{fmtDate(d.date)}</span>
              <span className={`chip w-24 justify-center ${KIND_STYLE[d.kind]}`}>{d.kind === "drill" ? "exam mode" : d.kind}</span>
              <span className="min-w-0 flex-1">{d.label}</span>
            </li>
          ))}
        </ol>
        {plan.unscheduled.length > 0 && <p className="mt-3 text-sm text-warn">Not yet scheduled before the target: {plan.unscheduled.map((x) => TOPIC_BY_ID[x].name).join(", ")}.</p>}
      </div>

      <div className="card">
        <h3 className="mb-3 font-semibold">Curriculum (weighted to the official blueprint)</h3>
        {PHASES.map((ph) => (
          <div key={ph.n} className="mb-3">
            <p className="text-sm font-semibold">Phase {ph.n}: {ph.name} <span className="muted font-normal">· {ph.desc}</span></p>
            {ph.n < 4 && (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {TOPICS.filter((x) => x.phase === ph.n).map((x) => (
                  <li key={x.id}><Link href={`/learn/${x.id}`} className={`chip !py-1 ${st.mastered[x.id] ? "bg-good text-white" : "border border-black/10 dark:border-white/15"}`}>{x.name}</Link></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
