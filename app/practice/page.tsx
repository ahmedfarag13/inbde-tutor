import { pageCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { PHASES, TOPICS } from "@/lib/blueprint";
import { analyze, today } from "@/lib/engine";
import StartButton from "@/components/StartButton";
import { heatClass } from "@/components/AreaBars";

export default async function Practice() {
  const { st } = await pageCtx();
  const qmap = await questionMap();
  const an = analyze(st, qmap);
  const t = today(st);
  const due = Object.values(st.srs).filter((c) => c.due <= t).length;
  const queued = Object.keys(st.srs).length;
  const bankByTopic: Record<string, number> = {};
  for (const q of Object.values(qmap)) bankByTopic[q.topic] = (bankByTopic[q.topic] || 0) + 1;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Practice</h1>
      <div className="card flex flex-wrap items-center gap-3">
        <div className="text-sm">
          <p className="font-semibold">Missed-question review</p>
          <p className="muted">{due} due today · {queued} in your spaced-repetition queue. A missed question comes back after 1, 2, 4, 8 and 16 days until you get it right every time.</p>
        </div>
        <span className="ml-auto"><StartButton mode="review">Review missed</StartButton></span>
      </div>
      {PHASES.slice(0, 3).map((ph) => (
        <div key={ph.n} className="card">
          <h3 className="mb-3 font-semibold">Phase {ph.n}: {ph.name}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {TOPICS.filter((x) => x.phase === ph.n).map((x) => {
              const a = an.byTopic[x.id];
              const v = a?.n ? Math.round((100 * a.c) / a.n) : null;
              return (
                <div key={x.id} className="flex items-center gap-2 rounded-xl border border-black/5 px-3 py-2 text-sm dark:border-white/10">
                  <span className={`h-3 w-3 shrink-0 rounded-full ${heatClass(v)}`} />
                  <span className="min-w-0 flex-1 truncate">{x.name} <span className="muted text-xs">({bankByTopic[x.id] || 0} Q)</span></span>
                  <StartButton mode="practice" topic={x.id} className="btn-ghost !px-3 !py-1" busyText="…">Drill 15</StartButton>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
