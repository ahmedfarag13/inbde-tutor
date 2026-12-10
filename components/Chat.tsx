"use client";
import { useEffect, useRef, useState } from "react";
import { md } from "@/lib/markdown";
import VoiceTalk from "@/components/VoiceTalk";

type Msg = { role: "user" | "assistant"; content: string };
const SUGGEST = [
  "Quiz me on my weakest topic",
  "Periodontitis staging vs grading: make me a table",
  "Give me a mnemonic for the cranial nerves",
  "What should I focus on this week?",
];

export default function Chat({ initial }: { initial: Msg[] }) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"text" | "talk">("talk");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setInput("");
    setMsgs((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text }) });
    if (!r.ok || !r.body) {
      const j = await r.json().catch(() => ({}));
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: j.error || "The professor is unavailable right now." }]);
      setBusy(false);
      return;
    }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let acc = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream: true });
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
    }
    setBusy(false);
  }

  async function reset() {
    await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reset: true }) });
    setMsgs([]);
  }

  const tabs = (
    <div className="mb-3 flex gap-1 rounded-xl bg-black/5 p-1 text-sm dark:bg-white/10">
      {(["talk", "text"] as const).map((t) => (
        <button key={t} onClick={() => setMode(t)} className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${mode === t ? "bg-white shadow-sm dark:bg-white/20" : "muted"}`}>
          {t === "talk" ? "🎙 Talk" : "💬 Text"}
        </button>
      ))}
    </div>
  );

  if (mode === "talk") return <div>{tabs}<VoiceTalk msgs={msgs} setMsgs={setMsgs} /></div>;

  return (
    <div>{tabs}
    <div className="flex h-[calc(100dvh-180px)] flex-col md:h-[calc(100dvh-130px)]">
      <div className="flex-1 space-y-3 overflow-y-auto pb-4">
        {!msgs.length && (
          <div className="card text-sm">
            <p className="font-semibold">Ask the Professor</p>
            <p className="muted mt-1">I can see your scores, weak areas and plan. Ask me to explain anything, quiz you, or tell you what to do next.</p>
            <div className="mt-3 flex flex-wrap gap-2">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)} className="chip border border-black/10 !px-3 !py-1.5 dark:border-white/15">{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            {m.role === "user" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2 text-sm text-white">{m.content}</div>
            ) : (
              <div className="card prose-prof !py-3 text-sm">{m.content ? <div dangerouslySetInnerHTML={{ __html: md(m.content) }} /> : <span className="muted animate-pulse">Thinking…</span>}</div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-black/5 pt-3 dark:border-white/10">
        <button type="button" onClick={reset} className="btn-ghost !px-3" title="New conversation">↺</button>
        <input value={input} onChange={(e) => setInput(e.target.value)} className="input" placeholder="Ask anything, or say 'quiz me on…'" />
        <button className="btn-primary" disabled={busy}>Send</button>
      </form>
    </div>
    </div>
  );
}
