"use client";
import { useState } from "react";
import { md } from "@/lib/markdown";

export default function Debrief({ initial }: { initial?: string }) {
  const [text, setText] = useState(initial || "");
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const r = await fetch("/api/debrief", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setText(j.md || "Could not generate the debrief.");
    setBusy(false);
  }
  return (
    <div>
      {text ? <div className="prose-prof text-sm" dangerouslySetInnerHTML={{ __html: md(text) }} /> : null}
      <button onClick={go} disabled={busy} className={text ? "btn-ghost mt-3" : "btn-primary"}>{busy ? "Professor is writing…" : text ? "Refresh debrief" : "Get today's debrief"}</button>
    </div>
  );
}
