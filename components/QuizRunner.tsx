"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Question } from "@/lib/types";
import PatientBoxView from "./PatientBoxView";

type Props = {
  setId: string;
  mode: string;
  label: string;
  questions: Question[];
  initialAnswers: Record<string, { ch: number; ms: number; cf?: 1 | 2 | 3 }>;
  timeLimitSec?: number;
  startedAt: number;
  topicNames: Record<string, string>;
};

const EXAM = ["diagnostic", "checkpoint", "mock"];
const L = "ABCDE";

export default function QuizRunner(p: Props) {
  const exam = EXAM.includes(p.mode);
  const [answers, setAnswers] = useState(p.initialAnswers);
  const firstOpen = Math.max(0, p.questions.findIndex((q) => !p.initialAnswers[q.id]));
  const [idx, setIdx] = useState(exam ? 0 : firstOpen);
  const [picked, setPicked] = useState<number | null>(null);
  const [conf, setConf] = useState<1 | 2 | 3>(2);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const qStart = useRef(Date.now());
  const [now, setNow] = useState(Date.now());

  const q = p.questions[idx];
  const done = answers[q?.id];
  const answeredCount = Object.keys(answers).length;

  useEffect(() => { qStart.current = Date.now(); setPicked(exam ? answers[q?.id]?.ch ?? null : null); setConf(2); /* eslint-disable-next-line */ }, [idx]);
  useEffect(() => { if (!p.timeLimitSec) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [p.timeLimitSec]);

  const remaining = p.timeLimitSec ? Math.max(0, p.timeLimitSec - Math.floor((now - p.startedAt) / 1000)) : null;
  useEffect(() => { if (remaining === 0 && exam) finish(true); /* eslint-disable-next-line */ }, [remaining]);

  async function submitAnswer(choice: number) {
    if (busy) return;
    setBusy(true);
    const ms = Date.now() - qStart.current + (exam ? answers[q.id]?.ms || 0 : 0);
    const r = await fetch("/api/set/answer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setId: p.setId, qid: q.id, ch: choice, ms, cf: conf }) });
    setBusy(false);
    if (!r.ok) { alert((await r.json().catch(() => ({}))).error || "Could not save. Check your connection."); return; }
    setAnswers((a) => ({ ...a, [q.id]: { ch: choice, ms, cf: conf } }));
    if (exam && idx < p.questions.length - 1) setIdx(idx + 1);
  }

  async function finish(auto = false) {
    if (!auto && exam && answeredCount < p.questions.length && !confirm(`${p.questions.length - answeredCount} unanswered. Unanswered items are scored as wrong. Submit anyway?`)) return;
    setBusy(true);
    const r = await fetch("/api/set/complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ setId: p.setId }) });
    if (r.ok) window.location.href = `/results/${p.setId}`;
    else { setBusy(false); alert("Could not submit. Try again."); }
  }

  const fmt = (s: number) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" : ""}${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const allDone = answeredCount >= p.questions.length;
  const caseStart = useMemo(() => p.questions.findIndex((x) => x.patient), [p.questions]);

  if (!q) return null;
  const reveal = !exam && done;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">{p.label}</span>
        <span className="muted">· {idx + 1} / {p.questions.length}</span>
        {remaining !== null && <span className={`chip ml-auto ${remaining < 300 ? "bg-bad text-white" : "bg-brand-soft text-brand dark:bg-[#1c3438] dark:text-[#7cc4c9]"}`}>⏱ {fmt(remaining)}</span>}
        {exam && <button onClick={() => setShowGrid((s) => !s)} className={`btn-ghost !px-3 !py-1 ${remaining === null ? "ml-auto" : ""}`}>Navigator</button>}
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
        <div className="h-full bg-brand transition-all" style={{ width: `${(answeredCount / p.questions.length) * 100}%` }} />
      </div>

      {exam && showGrid && (
        <div className="card mb-4 grid grid-cols-10 gap-1.5 sm:grid-cols-[repeat(20,minmax(0,1fr))]">
          {p.questions.map((x, i) => (
            <button key={x.id} onClick={() => { setIdx(i); setShowGrid(false); }} className={`h-7 rounded text-[11px] font-semibold ${i === idx ? "ring-2 ring-brand" : ""} ${answers[x.id] ? "bg-brand text-white" : "bg-black/5 dark:bg-white/10"} ${flags.has(x.id) ? "!bg-warn text-white" : ""}`}>{i + 1}</button>
          ))}
        </div>
      )}

      {exam && idx === caseStart && caseStart > 0 && (
        <div className="mb-3 rounded-xl bg-brand-soft px-4 py-2 text-sm dark:bg-[#1c3438]">Case-based section begins. Read each patient box before the question.</div>
      )}

      <div className="card">
        <div className="muted mb-2 flex flex-wrap gap-2 text-xs">
          {!exam && <span>{p.topicNames[q.topic]}</span>}
          {!exam && <span>· {q.fk}</span>}
          {!exam && <span>· {"●".repeat(q.difficulty)}{"○".repeat(3 - q.difficulty)}</span>}
          {exam && <button onClick={() => setFlags((f) => { const n = new Set(f); if (n.has(q.id)) n.delete(q.id); else n.add(q.id); return n; })} className={`ml-auto chip ${flags.has(q.id) ? "bg-warn text-white" : "border border-black/10 dark:border-white/15"}`}>⚑ {flags.has(q.id) ? "Flagged" : "Flag"}</button>}
        </div>
        {q.patient && <PatientBoxView p={q.patient} />}
        <p className="mt-2 text-[15px] leading-relaxed sm:text-base">{q.stem}</p>

        <div className="mt-4 space-y-2">
          {q.options.map((o, i) => {
            const chosen = (reveal ? done.ch : picked) === i;
            let cls = "border-black/10 dark:border-white/15 hover:border-brand";
            if (reveal) {
              if (i === q.answer) cls = "border-good bg-good/10";
              else if (chosen) cls = "border-bad bg-bad/10";
              else cls = "border-black/10 dark:border-white/15 opacity-80";
            } else if (chosen) cls = "border-brand bg-brand-soft dark:bg-[#1c3438]";
            return (
              <div key={i}>
                <button disabled={Boolean(reveal) || busy} onClick={() => setPicked(i)} className={`flex w-full items-start gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-sm transition ${cls}`}>
                  <span className="mt-px font-bold">{L[i]}.</span><span>{o}</span>
                </button>
                {reveal && (
                  <p className={`ml-8 mt-1 text-xs leading-relaxed ${i === q.answer ? "text-good" : "muted"}`}>{i === q.answer ? "✓ " : chosen ? "✗ " : ""}{q.why[i]}</p>
                )}
              </div>
            );
          })}
        </div>

        {reveal && q.pearl && <div className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm dark:bg-[#1c3438]"><strong>Pearl:</strong> {q.pearl}</div>}

        {!reveal && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="muted text-xs">Confidence:</span>
            {([[1, "Guess"], [2, "Unsure"], [3, "Sure"]] as const).map(([v, t]) => (
              <button key={v} onClick={() => setConf(v)} className={`chip !px-3 !py-1 ${conf === v ? "bg-ink text-white dark:bg-white dark:text-ink" : "border border-black/10 dark:border-white/15"}`}>{t}</button>
            ))}
            <button disabled={picked === null || busy} onClick={() => picked !== null && submitAnswer(picked)} className="btn-primary ml-auto">{exam ? (idx < p.questions.length - 1 ? "Save & next" : "Save") : "Submit"}</button>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button className="btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>← Prev</button>
        {(!exam && reveal && idx < p.questions.length - 1) && <button className="btn-primary" onClick={() => setIdx(idx + 1)}>Next question →</button>}
        {exam && idx < p.questions.length - 1 && <button className="btn-ghost" onClick={() => setIdx(idx + 1)}>Skip →</button>}
        {(exam || allDone) && <button className={`${allDone ? "btn-primary" : "btn-ghost"} ml-auto`} disabled={busy} onClick={() => finish()}>{busy ? "Scoring…" : exam ? "Submit exam" : "Finish & see results"}</button>}
      </div>
      {exam && <p className="muted mt-3 text-xs">Answers are saved as you go. You can close this page and resume later, but the timer keeps running.</p>}
    </div>
  );
}
