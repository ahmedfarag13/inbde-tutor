"use client";
import { useState } from "react";

export default function StartButton({ mode, topic, full, children, className = "btn-primary", busyText = "Preparing…" }: { mode: string; topic?: string; full?: boolean; children: React.ReactNode; className?: string; busyText?: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    setBusy(true);
    setMsg("");
    const r = await fetch("/api/set/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, topic, full }) });
    const j = await r.json().catch(() => ({}));
    if (j.id) { window.location.href = `/quiz/${j.id}`; return; }
    setBusy(false);
    setMsg(j.empty ? "Nothing due right now. Good, you're clear." : j.error || "Could not start.");
  }
  return (
    <span className="inline-flex flex-col">
      <button onClick={go} disabled={busy} className={className}>{busy ? busyText : children}</button>
      {msg && <span className="muted mt-1 text-xs">{msg}</span>}
    </span>
  );
}
