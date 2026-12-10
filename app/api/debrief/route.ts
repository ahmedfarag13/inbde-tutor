import { NextResponse } from "next/server";
import { apiCtx } from "@/lib/ctx";
import { questionMap } from "@/lib/questions";
import { analyze, buildPlan, progressSummary, saveState, today, touchDay } from "@/lib/engine";
import { todayIn } from "@/lib/dates";
import { professorText } from "@/lib/ai";
import { TOPIC_BY_ID } from "@/lib/blueprint";

export const maxDuration = 90;

export async function POST() {
  const c = await apiCtx();
  if ("error" in c) return c.error;
  const { session, st } = c;
  const t = today(st);
  const tz = st.profile?.tz || "America/New_York";
  const qmap = await questionMap();
  const todays = st.attempts.filter((a) => todayIn(tz, new Date(a.at)) === t);
  const missed = todays.filter((a) => !a.c).map((a) => qmap[a.q]).filter(Boolean);
  const correct = todays.filter((a) => a.c).length;
  const masteredToday = Object.entries(st.mastered).filter(([, v]) => v.date === t).map(([k]) => TOPIC_BY_ID[k]?.name);
  const plan = buildPlan(st);
  const tomorrow = plan.days[1];
  const an = analyze(st, qmap);
  const tomorrowLine = tomorrow ? `${tomorrow.kind}: ${tomorrow.label}` : "exam";

  const fallback = `## Today\nYou answered ${todays.length} questions, ${correct} correct (${todays.length ? Math.round((100 * correct) / todays.length) : 0}%).\n\n## Mastered\n${masteredToday.length ? masteredToday.map((m) => "- " + m).join("\n") : "- Nothing new mastered today"}\n\n## Missed\n${missed.slice(0, 10).map((q) => `- ${TOPIC_BY_ID[q.topic]?.name}: ${q.pearl || q.options[q.answer]}`).join("\n") || "- No misses"}\n\n## Tomorrow\n${tomorrowLine}. Your ${Object.keys(st.srs).length} missed questions come back on schedule in the warm-up.`;

  const prompt = `Write today's end-of-day debrief for the student. Be direct and specific, under 300 words, markdown.
Today: ${todays.length} answered, ${correct} correct. Mastered today: ${masteredToday.join(", ") || "none"}.
Missed today:
${missed.slice(0, 20).map((q) => `- [${TOPIC_BY_ID[q.topic]?.name}, ${q.skill}] ${q.stem.slice(0, 140)} → correct: ${q.options[q.answer]}`).join("\n") || "(none)"}
Tomorrow's plan: ${tomorrowLine}.
Progress: ${progressSummary(st, an)}
Sections: ## Score  ## What you mastered  ## What you missed and why (name exact terms)  ## Tomorrow's focus (exact)  ## One thing to say out loud before bed (a single recall prompt)`;
  const text = (await professorText(prompt, 1200)) || fallback;
  const day = touchDay(st, t);
  day.debrief = text;
  day.steps.debrief = true;
  await saveState(session.uid, st);
  return NextResponse.json({ md: text });
}
