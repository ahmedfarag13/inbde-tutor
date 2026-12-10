type Row = { key: string; label: string; n: number; c: number; weight?: number };

export const heatClass = (pct: number | null) =>
  pct === null ? "bg-black/10 dark:bg-white/10" : pct >= 80 ? "bg-good" : pct >= 65 ? "bg-warn" : "bg-bad";

export default function AreaBars({ rows, title }: { rows: Row[]; title: string }) {
  return (
    <div className="card">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-2">
        {rows.map((r) => {
          const pct = r.n ? Math.round((100 * r.c) / r.n) : null;
          return (
            <div key={r.key} className="text-sm">
              <div className="flex justify-between gap-2">
                <span className="truncate"><span className="font-semibold">{r.key}</span> <span className="muted">{r.label}</span></span>
                <span className="shrink-0 tabular-nums">{pct === null ? <span className="muted">n/a</span> : `${pct}%`} <span className="muted text-xs">({r.c}/{r.n}{r.weight ? ` · ${r.weight}% of exam` : ""})</span></span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                <div className={`h-full ${heatClass(pct)}`} style={{ width: `${pct ?? 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
