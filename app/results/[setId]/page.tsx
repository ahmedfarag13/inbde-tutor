import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { pageCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { CC_AREAS, FK_AREAS, TOPIC_BY_ID } from "@/lib/blueprint";
import { MASTERY_PCT, currentTopic, missedInSet } from "@/lib/engine";
import AreaBars from "@/components/AreaBars";
import PatientBoxView from "@/components/PatientBoxView";
import StartButton from "@/components/StartButton";
import { md } from "@/lib/markdown";

const L = "ABCDE";

export default async function Results({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const { st } = await pageCtx();
  const set = st.sets[setId];
  if (!set) notFound();
  if (!set.completedAt || !set.result) redirect(`/quiz/${setId}`);
  const r = set.result;
  const qmap = await questionMap();
  const missed = missedInSet(set, qmap);
  const lessonFail = set.mode === "lesson" && r.pct < MASTERY_PCT;
  const lessonPass = set.mode === "lesson" && r.pct >= MASTERY_PCT;
  const next = currentTopic(st);
  const mins = Math.round(set.qids.reduce((s, id) => s + (set.answers[id]?.ms || 0), 0) / 60000);

  return (
    <div className="space-y-5">
      <div className="card">
        <p className="text-sm font-semibold text-brand">{set.label}</p>
        <div className="mt-2 flex flex-wrap items-end gap-4">
          <div className={`text-5xl font-bold tabular-nums ${r.pct >= 80 ? "text-good" : r.pct >= 65 ? "text-warn" : "text-bad"}`}>{r.pct}%</div>
          <div className="muted pb-1 text-sm">{r.correct} of {r.total} correct · {mins} min</div>
        </div>
        {lessonPass && <p className="mt-3 rounded-xl bg-good/10 px-4 py-2 text-sm text-good">Mastered: you cleared the {MASTERY_PCT}% bar. {next ? <>Next topic: <strong>{TOPIC_BY_ID[next].name}</strong>.</> : "All topics mastered."}</p>}
        {lessonFail && <p className="mt-3 rounded-xl bg-bad/10 px-4 py-2 text-sm text-bad">Not yet. You need {MASTERY_PCT}% to move on. Review the misses below, re-read the lesson, then retake the quiz. You&apos;ll get fresh questions.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {lessonFail && set.topic && <Link className="btn-ghost" href={`/learn/${set.topic}`}>Re-read lesson</Link>}
          {lessonFail && set.topic && <StartButton mode="lesson" topic={set.topic}>Retake quiz</StartButton>}
          <Link className={lessonFail ? "btn-ghost" : "btn-primary"} href="/today">Back to Today</Link>
          <Link className="btn-ghost" href="/dashboard">Progress</Link>
        </div>
      </div>

      {r.review && (
        <div className="card">
          <p className="mb-2 text-sm font-semibold text-brand">Professor Hale&apos;s review</p>
          <div className="prose-prof text-sm" dangerouslySetInnerHTML={{ __html: md(r.review) }} />
        </div>
      )}

      {set.qids.length >= 20 && (
        <div className="grid gap-5 md:grid-cols-2">
          <AreaBars title="Foundation Knowledge areas" rows={FK_AREAS.filter((f) => r.byFk[f.id]).map((f) => ({ key: f.id, label: f.name, weight: f.weight, ...r.byFk[f.id] }))} />
          <div className="space-y-5">
            <AreaBars title="Clinical content areas" rows={CC_AREAS.filter((c) => r.byCc[c.id]).map((c) => ({ key: c.id, label: c.name, weight: c.weight, ...r.byCc[c.id] }))} />
            {Object.keys(r.byTopic).length > 1 && (
              <AreaBars title="Topics" rows={Object.entries(r.byTopic).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n).map(([k, v]) => ({ key: "", label: TOPIC_BY_ID[k]?.name ?? k, ...v }))} />
            )}
          </div>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-bold">{missed.length ? `What you got wrong (${missed.length})` : "No misses. Clean sheet."}</h2>
        <div className="space-y-3">
          {missed.map((q) => {
            const ch = set.answers[q.id]?.ch ?? -1;
            return (
              <details key={q.id} className="card group">
                <summary className="cursor-pointer list-none text-sm">
                  <span className="muted text-xs">{TOPIC_BY_ID[q.topic]?.name} · {q.fk} · {q.skill}</span>
                  <p className="mt-1 line-clamp-2 group-open:line-clamp-none">{q.stem}</p>
                </summary>
                <div className="mt-3 text-sm">
                  {q.patient && <PatientBoxView p={q.patient} />}
                  {q.options.map((o, i) => (
                    <div key={i} className={`mt-2 rounded-lg px-3 py-2 ${i === q.answer ? "bg-good/10" : i === ch ? "bg-bad/10" : ""}`}>
                      <p><strong>{L[i]}.</strong> {o} {i === q.answer && <span className="chip ml-1 bg-good text-white">correct</span>}{i === ch && <span className="chip ml-1 bg-bad text-white">your answer</span>}</p>
                      <p className="muted mt-0.5 text-xs">{q.why[i]}</p>
                    </div>
                  ))}
                  {ch === -1 && <p className="mt-2 text-xs text-bad">Not answered.</p>}
                  {q.pearl && <p className="mt-3 rounded-lg bg-brand-soft px-3 py-2 dark:bg-[#1c3438]"><strong>Pearl:</strong> {q.pearl}</p>}
                  <p className="muted mt-2 text-xs">This question is now in your spaced-repetition queue.</p>
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </div>
  );
}
