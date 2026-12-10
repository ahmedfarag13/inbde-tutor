import type { PatientBox } from "@/lib/types";

const ROWS: [keyof PatientBox, string][] = [
  ["age", "Age"], ["sex", "Sex"], ["chiefComplaint", "Chief complaint"], ["history", "Medical / dental history"],
  ["meds", "Current medications"], ["vitals", "Vital signs"], ["findings", "Clinical / radiographic findings"],
];

export default function PatientBoxView({ p }: { p: PatientBox }) {
  return (
    <div className="mb-3 overflow-hidden rounded-xl border border-brand/30 text-sm">
      <div className="bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">Patient box</div>
      <dl className="grid grid-cols-1 sm:grid-cols-[170px_1fr]">
        {ROWS.filter(([k]) => p[k]).map(([k, label]) => (
          <div key={k} className="contents">
            <dt className="border-t border-brand/15 bg-brand-soft/60 px-3 py-1.5 font-semibold dark:bg-[#1c3438]/60">{label}</dt>
            <dd className="border-t border-brand/15 px-3 py-1.5">{p[k]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
