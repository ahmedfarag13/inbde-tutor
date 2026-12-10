"use client";
import { useEffect, useState } from "react";
import { md } from "@/lib/markdown";

export default function Lesson({ topic, initial, keyPoints }: { topic: string; initial: string | null; keyPoints: string[] }) {
  const [text, setText] = useState(initial);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/lesson", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic, viewed: true }) });
    if (initial) return;
    fetch("/api/lesson", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic }) })
      .then((r) => r.json())
      .then((j) => (j.md ? setText(j.md) : setErr(j.error || "Lesson unavailable")))
      .catch(() => setErr("Lesson unavailable"));
  }, [topic, initial]);

  if (text) return <div className="prose-prof" dangerouslySetInnerHTML={{ __html: md(text) }} />;
  return (
    <div>
      {!err && <p className="muted mb-4 animate-pulse text-sm">Professor Hale is writing your lesson (about 20–40 seconds the first time)…</p>}
      {err && <p className="mb-4 text-sm text-bad">{err}. Here are the high-yield points:</p>}
      <h2 className="mb-2 font-semibold">High-yield points</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-sm">{keyPoints.map((k) => <li key={k}>{k}</li>)}</ul>
    </div>
  );
}
