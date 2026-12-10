"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Hands-free spoken conversation with Professor Hale.
// Listen (browser speech recognition) → send → stream reply → speak it sentence by sentence → listen again.

type Msg = { role: "user" | "assistant"; content: string };
type Phase = "idle" | "listening" | "thinking" | "speaking";

/* eslint-disable @typescript-eslint/no-explicit-any */
function getRecognizer(): any | null {
  if (typeof window === "undefined") return null;
  const W = window as any;
  const R = W.SpeechRecognition || W.webkitSpeechRecognition;
  return R ? new R() : null;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const vs = typeof speechSynthesis !== "undefined" ? speechSynthesis.getVoices() : [];
  const en = vs.filter((v) => /^en[-_]/i.test(v.lang));
  const pref = [/natural/i, /premium|enhanced/i, /google us english/i, /samantha|daniel|alex|aaron|evan/i, /en-us/i];
  for (const p of pref) {
    const v = en.find((x) => p.test(x.name) || p.test(x.lang));
    if (v) return v;
  }
  return en[0] || vs[0] || null;
}

// Strip markdown so it reads naturally out loud.
function speakable(t: string) {
  return t
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\|/g, ", ")
    .replace(/[#*_`>]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const STARTERS = [
  { label: "Oral quiz on my weakest topic", text: "Give me a spoken oral quiz on my weakest topic. One question at a time." },
  { label: "Quiz me on oral pathology", text: "Oral quiz on oral pathology, starting with my known weak spots." },
  { label: "Explain perio staging vs grading", text: "Explain periodontitis staging versus grading out loud, then check my understanding with one question." },
  { label: "Rapid-fire terminology", text: "Rapid-fire terminology drill: ask me short exact-term questions, one at a time." },
];

export default function VoiceTalk({ msgs, setMsgs }: { msgs: Msg[]; setMsgs: React.Dispatch<React.SetStateAction<Msg[]>> }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [supported, setSupported] = useState(true);
  const [handsFree, setHandsFree] = useState(true);
  const [interim, setInterim] = useState("");
  const [rate, setRate] = useState(1.05);
  const recRef = useRef<any>(null);
  const activeRef = useRef(false); // conversation running
  const handsFreeRef = useRef(handsFree);
  const queueRef = useRef<string[]>([]);
  const speakingRef = useRef(false);
  const streamDoneRef = useRef(true);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const rateRef = useRef(rate);
  handsFreeRef.current = handsFree;
  rateRef.current = rate;

  useEffect(() => {
    setSupported(!!getRecognizer() && typeof speechSynthesis !== "undefined");
    const load = () => { voiceRef.current = pickVoice(); };
    load();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.onvoiceschanged = load;
    return () => { activeRef.current = false; try { recRef.current?.abort(); } catch {} ; if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); };
  }, []);

  const listen = useCallback(() => {
    const rec = getRecognizer();
    if (!rec) return;
    recRef.current = rec;
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    let final = "";
    rec.onresult = (e: any) => {
      let tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final += r[0].transcript;
        else tmp += r[0].transcript;
      }
      setInterim(final + tmp);
    };
    rec.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        activeRef.current = false;
        setPhase("idle");
        alert("Microphone access is blocked. Allow the microphone for this site in your browser settings.");
      }
    };
    rec.onend = () => {
      const text = final.trim();
      setInterim("");
      if (!activeRef.current) { setPhase("idle"); return; }
      if (text) send(text);
      else if (handsFreeRef.current) listen(); // silence: keep listening
      else setPhase("idle");
    };
    setPhase("listening");
    try { rec.start(); } catch { /* already started */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pump = useCallback(() => {
    if (speakingRef.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      if (streamDoneRef.current) {
        if (activeRef.current && handsFreeRef.current) listen();
        else setPhase("idle");
      }
      return;
    }
    const u = new SpeechSynthesisUtterance(next);
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = rateRef.current;
    u.onend = u.onerror = () => { speakingRef.current = false; pump(); };
    speakingRef.current = true;
    setPhase("speaking");
    speechSynthesis.speak(u);
  }, [listen]);

  const send = useCallback(async (text: string) => {
    setPhase("thinking");
    setMsgs((m) => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
    queueRef.current = [];
    streamDoneRef.current = false;
    let acc = "";
    let spokenUpTo = 0;
    const flush = (all: boolean) => {
      const rest = acc.slice(spokenUpTo);
      const m = all ? rest.length : (() => {
        const idx = Math.max(rest.lastIndexOf(". "), rest.lastIndexOf("? "), rest.lastIndexOf("! "), rest.lastIndexOf("\n"));
        return idx >= 0 ? idx + 1 : 0;
      })();
      if (m > 0) {
        const chunk = speakable(rest.slice(0, m));
        spokenUpTo += m;
        if (chunk) { queueRef.current.push(chunk); pump(); }
      }
    };
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: text, voice: true }) });
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => ({}));
        acc = j.error || "I'm unavailable right now. Try again in a moment.";
        setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
      } else {
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += dec.decode(value, { stream: true });
          setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
          flush(false);
        }
      }
    } catch {
      acc = "The connection dropped. Say that again?";
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: acc }]);
    }
    flush(true);
    streamDoneRef.current = true;
    pump();
  }, [pump, setMsgs]);

  function start(text?: string) {
    activeRef.current = true;
    speechSynthesis.cancel();
    // A spoken utterance must start from a tap on iOS; prime the engine.
    speechSynthesis.speak(new SpeechSynthesisUtterance(""));
    if (text) send(text);
    else listen();
  }

  function stop() {
    activeRef.current = false;
    queueRef.current = [];
    speakingRef.current = false;
    try { recRef.current?.abort(); } catch {}
    speechSynthesis.cancel();
    setPhase("idle");
    setInterim("");
  }

  // Tap while he's talking = interrupt and answer.
  function interrupt() {
    queueRef.current = [];
    speakingRef.current = false;
    speechSynthesis.cancel();
    activeRef.current = true;
    listen();
  }

  if (!supported) {
    return (
      <div className="card text-sm">
        <p className="font-semibold">Voice isn't supported in this browser</p>
        <p className="muted mt-1">Use Chrome (Android/desktop/Mac) or Safari on iPhone. Firefox doesn't support speech recognition yet. You can still use the Text tab.</p>
      </div>
    );
  }

  const lastProf = [...msgs].reverse().find((m) => m.role === "assistant")?.content || "";
  const label = { idle: "Tap to talk", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking (tap to interrupt)" }[phase];

  return (
    <div className="flex h-[calc(100dvh-180px)] flex-col items-center md:h-[calc(100dvh-130px)]">
      <div className="card w-full flex-1 overflow-y-auto text-sm">
        {lastProf ? (
          <>
            <p className="muted mb-1 text-xs font-semibold uppercase tracking-wide">Professor Hale</p>
            <p className="whitespace-pre-wrap leading-relaxed">{speakable(lastProf) || "…"}</p>
          </>
        ) : (
          <>
            <p className="font-semibold">Talk with Professor Hale</p>
            <p className="muted mt-1">Speak naturally. He answers out loud, then listens for your reply. For quiz answers you can say the letter (&quot;B&quot;) or the answer itself. Say &quot;repeat&quot;, &quot;slower&quot;, &quot;I don&apos;t know&quot; or &quot;explain more&quot; any time.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button key={s.label} onClick={() => start(s.text)} className="chip border border-black/10 !px-3 !py-1.5 dark:border-white/15">{s.label}</button>
              ))}
            </div>
          </>
        )}
        {interim && <p className="mt-4 rounded-lg bg-brand-soft px-3 py-2 text-brand">You: {interim}</p>}
      </div>

      <button
        onClick={() => (phase === "idle" ? start() : phase === "speaking" ? interrupt() : phase === "listening" ? stop() : undefined)}
        className={`mt-5 grid h-24 w-24 place-items-center rounded-full text-white shadow-lg transition ${
          phase === "listening" ? "animate-pulse bg-bad" : phase === "speaking" ? "bg-brand ring-8 ring-brand/20" : phase === "thinking" ? "bg-brand/60" : "bg-brand"
        }`}
        aria-label={label}
      >
        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V22h2v-3.08A7 7 0 0 0 19 12h-2Z" /></svg>
      </button>
      <p className="muted mt-2 text-sm">{label}</p>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={handsFree} onChange={(e) => setHandsFree(e.target.checked)} /> Hands-free (auto-listen)</label>
        <label className="flex items-center gap-1.5">Speed
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="input !w-auto !py-0.5 !text-xs">
            <option value={0.9}>Slow</option><option value={1.05}>Normal</option><option value={1.25}>Fast</option>
          </select>
        </label>
        {phase !== "idle" && <button onClick={stop} className="btn-ghost !px-2 !py-1 !text-xs">End conversation</button>}
      </div>
    </div>
  );
}
