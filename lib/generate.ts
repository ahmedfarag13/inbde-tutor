import "server-only";
import { TOPIC_BY_ID } from "./blueprint";
import { professorText } from "./ai";
import { addGenerated, allQuestions, validQuestion } from "./questions";
import type { Question } from "./types";

/** Professor writes new original INBDE-style items for a topic and adds them to the bank. */
export async function generateQuestions(topicId: string, n: number): Promise<number> {
  const t = TOPIC_BY_ID[topicId];
  if (!t) return 0;
  const existing = (await allQuestions()).filter((q) => q.topic === topicId);
  const avoid = existing.slice(-40).map((q) => "- " + q.stem.slice(0, 110)).join("\n");
  const prompt = `Write ${n} ORIGINAL INBDE-style multiple-choice questions on: ${t.name}.
High-yield points to cover (spread across them, don't only test these):
${t.keyPoints.map((k) => "- " + k).join("\n")}

Rules:
- One best answer, 4 options (A-D). Plausible distractors. No "all of the above".
- About 40% case-based with a patient box (age, sex, chief complaint, history, meds, vitals, and clinical/radiographic findings described in words).
- Mix difficulty 1-3; skills: recall, application, terminology (exact term required), calculation where natural.
- For EVERY option give a 1-2 sentence explanation of why it is right or wrong.
- Vary the position of the correct answer.
- Do not copy from commercial question banks. Do not repeat these existing stems:
${avoid || "(none)"}

Return ONLY a JSON array, no prose, items shaped exactly:
{"fk":"${t.fk[0]}","cc":"${t.cc}","difficulty":2,"skill":"application","patient":{"age":"","sex":"","chiefComplaint":"","history":"","meds":"","vitals":"","findings":""} or null,"stem":"","options":["","","",""],"answer":0,"why":["","","",""],"pearl":""}
fk must be one of ${t.fk.join(", ")}.`;
  const text = await professorText(prompt, 8000);
  if (!text) return 0;
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end < 0) return 0;
  let arr: Partial<Question>[] = [];
  try { arr = JSON.parse(text.slice(start, end + 1)); } catch { return 0; }
  const stamp = Date.now().toString(36);
  const good: Question[] = [];
  arr.forEach((raw, i) => {
    const q = {
      ...raw,
      id: `${topicId}:g${stamp}${i}`,
      topic: topicId,
      fk: t.fk.includes(raw.fk as never) ? raw.fk : t.fk[0],
      cc: (["DTP", "OHM", "PP"] as const).includes(raw.cc as never) ? raw.cc : t.cc,
      difficulty: [1, 2, 3].includes(Number(raw.difficulty)) ? Number(raw.difficulty) : 2,
      skill: ["recall", "application", "terminology", "calculation"].includes(String(raw.skill)) ? raw.skill : "application",
      patient: raw.patient && Object.values(raw.patient).some(Boolean) ? raw.patient : undefined,
      source: "generated",
    } as Question;
    if (validQuestion(q)) good.push(q);
  });
  if (good.length) await addGenerated(topicId, good);
  return good.length;
}
