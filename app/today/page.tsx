import Link from "next/link";
import { pageCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { TOPIC_BY_ID, TOPICS } from "@/lib/blueprint";
import { analyze, buildPlan, currentTopic, today, MASTERY_PCT } from "@/lib/engine";
import { diffDays, fmtDate } from "@/lib/dates";
import StartButton from "@/components/StartButton";
import Debrief from "@/components/Debrief";

function Step({ n, title, done, children, active }: { n: string; title: string; done?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <div className={`card flex gap-4 ${active ? "ring-2 ring-brand" : ""}`}>
      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${done ? "bg-good text-white" : active ? "bg-brand text-white" : "bg-black/5 dark:bg-white/10"}`}>{done ? "✓" : n}</div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{title}</h3>
        <div className="mt-1 text-sm">{children}</div>
      </div>
    </div>
  );
}

export default async function Today() {
  const { st } = await pageCtx();
  const p = st.profile!;
  const t = today(st);
  const qmap = await questionMap();
  const an = analyze(st, qmap);
  const plan = buildPlan(st);
  const day = st.days[t];
  const steps = day?.steps || {};
  const diag = st.diagnosticSetId ? st.sets[st.diagnosticSetId] : undefined;
  const diagDone = Boolean(diag?.completedAt);
  const diagOpen = Object.values(st.sets).find((s) => s.mode === "diagnostic" && !s.completedAt);
  const cur = currentTopic(st);
  const curT = cur ? TOPIC_BY_ID[cur] : null;
  const todayPlan = plan.days[0];
  const lastAct = st.lastActive && st.lastActive !== t ? st.lastActive : [...Object.keys(st.days)].filter((d) => d < t && st.days[d].answered > 0).sort().pop();
  const missedDays = lastAct ? Math.max(0, diffDays(lastAct, t) - 1) : 0;
  const due = Object.values(st.srs).filter((c) => c.due <= t).length;
  const masteredToday = Object.entries(st.mastered).filter(([, v]) => v.date === t).map(([k]) => k);
  const quizDoneToday = Boolean(steps.quiz);
  const lessonScoreToday = cur && st.topicScores[cur]?.length && day?.topic === cur ? st.topicScores[cur].at(-1) : undefined;
  const special = todayPlan && ["checkpoint", "mock", "drill", "final"].includes(todayPlan.kind) ? todayPlan : null;
  const openCheckpoint = Object.values(st.sets).some((s) => s.mode === "checkpoint" && s.completedAt && diffDays(new Date(s.completedAt).toISOString().slice(0, 10), t) <= 0);
  const daysLeft = diffDays(t, p.examDate);
  const hasAttempts = st.attempts.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <p className="muted text-sm">{fmtDate(t, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1 className="text-2xl font-bold">Today&apos;s session</h1>
        </div>
        <div className="ml-auto flex gap-2 text-sm">
          <span className="chip bg-brand-soft !py-1 text-brand dark:bg-[#1c3438] dark:text-[#7cc4c9]">{daysLeft} days to target</span>
          <span className="chip bg-black/5 !py-1 dark:bg-white/10">🔥 {an.streak}-day streak</span>
          <span className="chip bg-black/5 !py-1 dark:bg-white/10">Readiness {an.readiness}%</span>
        </div>
      </div>

      {missedDays > 0 && diagDone && (
        <div className="card border-l-4 !border-l-warn">
          <p className="font-semibold">You missed {missedDays} day{missedDays > 1 ? "s" : ""}. No topic gets dropped.</p>
          <p className="muted mt-1 text-sm">We open with a longer catch-up recall, then pick up exactly where you left off. Your plan has been reshuffled to fit the time left.</p>
        </div>
      )}

      {!diagDone && (
        <Step n="0" title="Day 1 diagnostic exam" active>
          <p className="muted">About 64 questions across all 10 Foundation Knowledge areas and all 3 clinical content areas, timed at real-exam pace (63 s per item, about 67 min). No feedback until the end. It produces your starting Readiness Map. Don&apos;t look anything up. I need to see your true baseline.</p>
          <div className="mt-3"><StartButton mode="diagnostic" busyText="Building your diagnostic…">{diagOpen ? "Resume diagnostic" : "Start diagnostic"}</StartButton></div>
        </Step>
      )}

      {special && diagDone && (
        <div className="card border-l-4 !border-l-brand">
          <p className="text-sm font-semibold text-brand">Today is scheduled as: {special.kind === "drill" ? "exam mode" : special.kind}</p>
          <p className="mt-1">{special.label}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {special.kind === "checkpoint" && !openCheckpoint && <StartButton mode="checkpoint">Start weekly checkpoint (50 Q, timed)</StartButton>}
            {special.kind === "mock" && <Link href="/exams" className="btn-primary">Go to mock exam</Link>}
            {special.kind === "drill" && <><StartButton mode="checkpoint">Timed mixed block (50 Q)</StartButton><StartButton mode="review" className="btn-ghost">Drill missed questions</StartButton></>}
          </div>
        </div>
      )}

      {diagDone && (
        <>
          <Step n="a" title={missedDays > 0 ? "Catch-up recall quiz" : "Warm-up recall (spaced repetition)"} done={steps.warmup} active={!steps.warmup}>
            <p className="muted">{hasAttempts ? `Yesterday's material and your weak points. ${due} missed question${due === 1 ? "" : "s"} due for review.` : "Nothing to recall yet."}</p>
            {!steps.warmup && hasAttempts && <div className="mt-3"><StartButton mode={missedDays > 0 ? "catchup" : "warmup"}>Start warm-up</StartButton></div>}
          </Step>

          <Step n="b" title={curT ? `New lesson: ${curT.name}` : "All lessons mastered"} done={Boolean(steps.lesson && day?.topic === cur) || masteredToday.length > 0 && !curT} active={Boolean(steps.warmup || !hasAttempts) && !steps.lesson}>
            {curT ? (
              <>
                <p className="muted">Phase {curT.phase} · {curT.fk.join(", ")}. A concise lesson with key tables, mnemonics and clinical relevance.</p>
                <div className="mt-3"><Link href={`/learn/${cur}`} className="btn-primary">Open lesson</Link></div>
              </>
            ) : <p className="muted">Every topic is above {MASTERY_PCT}%. You&apos;re in exam mode: mocks, timed blocks and weak-area drilling.</p>}
          </Step>

          {curT && (
            <Step n="c" title={`Lesson quiz: 20 INBDE-style questions (${MASTERY_PCT}% to pass)`} done={masteredToday.includes(cur!)} active={Boolean(steps.lesson) && !masteredToday.includes(cur!)}>
              <p className="muted">{lessonScoreToday !== undefined ? `Last attempt today: ${lessonScoreToday}%. ${lessonScoreToday >= MASTERY_PCT ? "Mastered." : "Not yet. Review the misses and retake."}` : "Includes case-based questions with patient boxes."}</p>
              <div className="mt-3"><StartButton mode="lesson" topic={cur!} busyText="Building your quiz…">{lessonScoreToday !== undefined ? "Retake quiz" : "Start quiz"}</StartButton></div>
            </Step>
          )}

          {masteredToday.length > 0 && curT && (
            <div className="card text-sm">
              <p><strong>Mastered today:</strong> {masteredToday.map((m) => TOPIC_BY_ID[m].name).join(", ")}. {todayPlan?.topics.includes(cur!) || plan.perDay > masteredToday.length ? <>Your plan has room for the next topic today: <strong>{curT.name}</strong>. Steps b–c above now point to it.</> : <>You&apos;re ahead of plan. Starting <strong>{curT.name}</strong> today is optional bonus progress.</>}</p>
            </div>
          )}

          <Step n="d" title="End-of-day debrief" done={steps.debrief} active={quizDoneToday && !steps.debrief}>
            <p className="muted mb-3">Score, what you got wrong and why, and tomorrow&apos;s focus.</p>
            <Debrief initial={day?.debrief} />
          </Step>
        </>
      )}

      {diagDone && (
        <div className="card text-sm">
          <h3 className="mb-2 font-semibold">Coming up</h3>
          <ul className="space-y-1">
            {plan.days.slice(1, 6).map((d) => (
              <li key={d.date} className="flex gap-3"><span className="muted w-24 shrink-0">{fmtDate(d.date)}</span><span>{d.label}</span></li>
            ))}
          </ul>
          {!plan.onTrack && (
            <p className="mt-3 rounded-lg bg-warn/10 px-3 py-2 text-warn">
              Honest assessment: {TOPICS.length - Object.keys(st.mastered).length} topics left at {plan.capacity} per day doesn&apos;t fit before {fmtDate(p.examDate)} with mocks included. Don&apos;t book that date. Projected ready date: <strong>{fmtDate(plan.recommendedExam, { month: "long", day: "numeric", year: "numeric" })}</strong>. I&apos;ll update this every day.
            </p>
          )}
          <Link href="/plan" className="mt-3 inline-block text-brand underline">Full plan →</Link>
        </div>
      )}
    </div>
  );
}
