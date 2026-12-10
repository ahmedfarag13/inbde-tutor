import "server-only";
import { BANK } from "@/data/questions";
import { TOPICS } from "./blueprint";
import { kvGet, kvSet } from "./store";
import type { Question } from "./types";

export const BANK_BY_ID: Record<string, Question> = Object.fromEntries(BANK.map((q) => [q.id, { ...q, source: "bank" as const }]));

let generatedCache: { at: number; list: Question[] } | null = null;

export async function generatedQuestions(): Promise<Question[]> {
  if (generatedCache && Date.now() - generatedCache.at < 30_000) return generatedCache.list;
  const all: Question[] = [];
  const lists = await Promise.all(TOPICS.map((t) => kvGet<Question[]>(`gen-${t.id}`).catch(() => null)));
  for (const l of lists) if (l) all.push(...l.map((q) => ({ ...q, source: "generated" as const })));
  generatedCache = { at: Date.now(), list: all };
  return all;
}

export async function allQuestions(): Promise<Question[]> {
  return [...BANK.map((q) => ({ ...q, source: "bank" as const })), ...(await generatedQuestions())];
}

export async function questionMap(): Promise<Record<string, Question>> {
  const all = await allQuestions();
  return Object.fromEntries(all.map((q) => [q.id, q]));
}

export async function addGenerated(topic: string, qs: Question[]) {
  const existing = (await kvGet<Question[]>(`gen-${topic}`)) || [];
  await kvSet(`gen-${topic}`, [...existing, ...qs]);
  generatedCache = null;
}

export function validQuestion(q: Partial<Question>): q is Question {
  return Boolean(
    q &&
      typeof q.stem === "string" &&
      Array.isArray(q.options) &&
      q.options.length >= 4 &&
      q.options.length <= 5 &&
      Array.isArray(q.why) &&
      q.why.length === q.options.length &&
      typeof q.answer === "number" &&
      q.answer >= 0 &&
      q.answer < q.options.length &&
      new Set(q.options).size === q.options.length
  );
}
