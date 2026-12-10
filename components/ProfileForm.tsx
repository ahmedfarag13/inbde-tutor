"use client";
import { useState } from "react";

type P = { name: string; examDate: string; examBooked: boolean; hoursPerDay: number; studyTimes: string[] };
const TIMES = ["Morning", "Afternoon", "Evening", "Late night"];

export default function ProfileForm({ initial, submitLabel, next }: { initial: P; submitLabel: string; next: string }) {
  const [p, setP] = useState<P>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...p, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) });
    if (!r.ok) { setErr((await r.json()).error || "Error"); setBusy(false); return; }
    window.location.href = next;
  }
  return (
    <form onSubmit={save} className="card space-y-5">
      <div><label className="label">Your name</label><input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
      <div>
        <label className="label">Target exam date</label>
        <input type="date" className="input" value={p.examDate} onChange={(e) => setP({ ...p, examDate: e.target.value })} required />
        <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={p.examBooked} onChange={(e) => setP({ ...p, examBooked: e.target.checked })} /> I have already booked this date with Pearson VUE</label>
      </div>
      <div>
        <label className="label">Study hours per day: {p.hoursPerDay}</label>
        <input type="range" min={1} max={10} step={0.5} value={p.hoursPerDay} onChange={(e) => setP({ ...p, hoursPerDay: Number(e.target.value) })} className="w-full accent-[#1f6f78]" />
      </div>
      <div>
        <label className="label">Preferred study times</label>
        <div className="flex flex-wrap gap-2">
          {TIMES.map((t) => {
            const on = p.studyTimes.includes(t);
            return (
              <button type="button" key={t} onClick={() => setP({ ...p, studyTimes: on ? p.studyTimes.filter((x) => x !== t) : [...p.studyTimes, t] })} className={`chip !px-3 !py-1.5 ${on ? "bg-brand text-white" : "border border-black/10 dark:border-white/15"}`}>{t}</button>
            );
          })}
        </div>
      </div>
      {err && <p className="text-sm text-bad">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
    </form>
  );
}
