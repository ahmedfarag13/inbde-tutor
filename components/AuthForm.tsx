"use client";
import { useState } from "react";
import Link from "next/link";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const fd = new FormData(e.currentTarget);
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(fd)) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || "Something went wrong"); setBusy(false); return; }
    window.location.href = j.next || "/today";
  }
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-brand text-lg font-bold text-white">PH</div>
        <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="muted mt-1 text-sm">Professor Hale · your INBDE tutor</p>
      </div>
      <form onSubmit={submit} className="card space-y-4">
        {mode === "signup" && (
          <div><label className="label">Name</label><input name="name" className="input" required autoComplete="name" /></div>
        )}
        <div><label className="label">Email</label><input name="email" type="email" className="input" required autoComplete="email" /></div>
        <div><label className="label">Password</label><input name="password" type="password" minLength={8} className="input" required autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
        {err && <p className="text-sm text-bad">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "…" : mode === "login" ? "Log in" : "Create account"}</button>
      </form>
      <p className="muted mt-4 text-center text-sm">
        {mode === "login" ? <>First time? <Link className="text-brand underline" href="/signup">Create your account</Link></> : <>Have an account? <Link className="text-brand underline" href="/login">Log in</Link></>}
      </p>
    </div>
  );
}
