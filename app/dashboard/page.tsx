import Link from "next/link";
import { pageCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { CC_AREAS, FK_AREAS, PHASES, TOPICS } from "@/lib/blueprint";
import { analyze, today } from "@/lib/engine";
import { addDays, fmtDate } from "@/lib/dates";
import { heatClass } from "@/components/AreaBars";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card !p-4">
      <p className="muted text-xs font-semibold uppercase tracking-wide">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {sub && <p className="muted text-xs">{sub}</p>}
    </div>
  );
}

export default async function Dashboard() {
  const { st } = await pageCtx();
  const qmap = await questionMap();
  const an = analyze(st, qmap);
  const t = today(st);
  const pct = (a?: { n: number; c: number }) => (a && a.n ? Math.round((100 * a.c) / a.n) : null);

  // 14-day accuracy trend
  const trendDays = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
  const trend = trendDays.map((d) => ({ d, v: pct(an.byDay[d]), n: an.byDay[d]?.n || 0 }));
  const W = 560, H = 140, pad = 24;
  const pts = trend.map((x, i) => (x.v === null ? null : [pad + (i * (W - 2 * pad)) / 13, H - pad - ((x.v / 100) * (H - 2 * pad))] as const));
  const path = pts.filter(Boolean).map((p, i) => `${i ? "L" : "M"}${p![0].toFixed(1)},${p![1].toFixed(1)}`).join(" ");
  const hours = (an.minutes / 60).toFixed(1);
  const totalAcc = pct(an.total);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Progress</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <div className="card col-span-2 !p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wide">Overall readiness</p>
          <div className="mt-2 flex items-center gap-4">
            <div className="relative h-20 w-20">
              <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="3.5" /><circle cx="18" cy="18" r="15.9" fill="none" stroke="#1f6f78" strokeWidth="3.5" strokeDasharray={`${an.readiness} 100`} strokeLinecap="round" /></svg>
              <span className="absolute inset-0 grid place-items-center text-lg font-bold">{an.readiness}%</span>
            </div>
            <div className="text-sm">
              <p>Predicted pass likelihood: <strong>{an.passLikelihood}%</strong></p>
              <p className="muted mt-1 text-xs">Estimate from accuracy weighted by the official FK weights, and how much of the curriculum you've mastered. It's a coaching estimate, not an official prediction.</p>
            </div>
          </div>
        </div>
        <Stat label="Streak" value={`${an.streak} d`} />
        <Stat label="Hours studied" value={hours} />
        <Stat label="Questions" value={String(an.total.n)} sub={totalAcc === null ? "" : `${totalAcc}% correct`} />
        <Stat label="Topics mastered" value={`${an.masteredCount}/${TOPICS.length}`} />
      </div>

      <div className="card">
        <h3 className="mb-2 font-semibold">Accuracy trend (last 14 days)</h3>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {[50, 65, 80].map((g) => { const y = H - pad - (g / 100) * (H - 2 * pad); return <g key={g}><line x1={pad} x2={W - pad} y1={y} y2={y} stroke="currentColor" strokeOpacity=".12" strokeDasharray="3 3" /><text x={2} y={y + 3} fontSize="9" fill="currentColor" opacity=".5">{g}</text></g>; })}
          {path && <path d={path} fill="none" stroke="#1f6f78" strokeWidth="2.5" />}
          {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#1f6f78"><title>{`${trend[i].d}: ${trend[i].v}% (${trend[i].n} Q)`}</title></circle>)}
          {trend.map((x, i) => i % 2 === 0 && <text key={x.d} x={pad + (i * (W - 2 * pad)) / 13} y={H - 6} fontSize="9" textAnchor="middle" fill="currentColor" opacity=".5">{fmtDate(x.d, { month: "numeric", day: "numeric" })}</text>)}
        </svg>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 font-semibold">Foundation Knowledge heat map</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {FK_AREAS.map((f) => {
              const v = pct(an.byFk[f.id]);
              return (
                <div key={f.id} className={`rounded-xl p-2.5 text-white ${heatClass(v)}`} title={f.name}>
                  <p className="text-xs font-bold">{f.id}</p>
                  <p className="text-lg font-bold">{v === null ? "–" : `${v}%`}</p>
                  <p className="text-[10px] leading-tight opacity-90">{f.weight}% of exam · {an.byFk[f.id]?.n || 0} Q</p>
                </div>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {CC_AREAS.map((c) => {
              const v = pct(an.byCc[c.id]);
              return (
                <div key={c.id} className={`rounded-xl p-2.5 text-white ${heatClass(v)}`}>
                  <p className="text-xs font-bold">{c.name}</p>
                  <p className="text-lg font-bold">{v === null ? "–" : `${v}%`}</p>
                  <p className="text-[10px] opacity-90">{c.weight}% of exam</p>
                </div>
              );
            })}
          </div>
          <p className="muted mt-3 text-xs">Green ≥80% · yellow 65–79% · red &lt;65% · grey = not tested yet</p>
        </div>

        <div className="card">
          <h3 className="mb-3 font-semibold">Recurring patterns</h3>
          {an.patterns.length ? (
            <ul className="space-y-2 text-sm">{an.patterns.map((x) => <li key={x} className="rounded-lg bg-warn/10 px-3 py-2">{x}</li>)}</ul>
          ) : <p className="muted text-sm">Not enough data yet. Patterns appear after 20–30 questions.</p>}
          <h3 className="mb-2 mt-5 font-semibold">By skill</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {["recall", "application", "terminology", "calculation"].map((s) => (
              <div key={s} className="flex justify-between rounded-lg bg-black/5 px-3 py-1.5 dark:bg-white/5"><span className="capitalize">{s}</span><span className="tabular-nums">{pct(an.bySkill[s]) ?? "–"}{pct(an.bySkill[s]) !== null ? "%" : ""}</span></div>
            ))}
            <div className="flex justify-between rounded-lg bg-black/5 px-3 py-1.5 dark:bg-white/5"><span>Case-based</span><span>{pct(an.byFormat.case) ?? "–"}{pct(an.byFormat.case) !== null ? "%" : ""}</span></div>
            <div className="flex justify-between rounded-lg bg-black/5 px-3 py-1.5 dark:bg-white/5"><span>Avg time / Q</span><span>{an.total.n ? Math.round(an.total.ms / an.total.n / 1000) : "–"} s</span></div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="mb-3 font-semibold">Topic map</h3>
        {PHASES.slice(0, 3).map((ph) => (
          <div key={ph.n} className="mb-4">
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">Phase {ph.n}: {ph.name}</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.filter((x) => x.phase === ph.n).map((x) => {
                const a = an.byTopic[x.id];
                const v = pct(a);
                const m = st.mastered[x.id];
                return (
                  <Link key={x.id} href={`/learn/${x.id}`} className="flex items-center gap-2 rounded-xl border border-black/5 px-3 py-2 text-sm hover:border-brand dark:border-white/10">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${heatClass(v)}`} />
                    <span className="min-w-0 flex-1 truncate">{x.name}</span>
                    <span className="muted shrink-0 text-xs tabular-nums">{v === null ? "–" : `${v}%`}{a?.n ? ` · ${Math.round(a.ms / a.n / 1000)}s` : ""}</span>
                    {m && <span className="chip bg-good text-white">✓</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
