import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { saveState, today } from "@/lib/engine";
import { todayIn } from "@/lib/dates";

export async function POST(req: Request) {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const b = await req.json();
  const tz = typeof b.tz === "string" && b.tz ? b.tz : st.profile?.tz || "America/New_York";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.examDate || "")) return NextResponse.json({ error: "Pick an exam date." }, { status: 400 });
  st.profile = {
    name: String(b.name || st.profile?.name || session.name || ""),
    examDate: b.examDate,
    examBooked: Boolean(b.examBooked),
    hoursPerDay: Math.max(1, Math.min(12, Number(b.hoursPerDay) || 4)),
    studyTimes: Array.isArray(b.studyTimes) ? b.studyTimes.map(String) : [],
    startDate: st.profile?.startDate || todayIn(tz),
    tz,
  };
  if (!st.lastActive) st.lastActive = today(st);
  await saveState(session.uid, st);
  return NextResponse.json({ ok: true });
}
