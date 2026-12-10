import "server-only";
import { CC_AREAS, FK_AREAS, TOPICS, TOPIC_BY_ID } from "./blueprint";
import { addDays, diffDays, todayIn } from "./dates";
import { loadStateRaw, saveStateRaw } from "./store";
import { emptyState, type Attempt, type Mode, type Question, type QuizSet, type SetResult, type UserState } from "./types";

export const MASTERY_PCT = 80;
export const SECONDS_PER_ITEM = 63; // 105 min per 100 items on the real exam
const SRS_INTERVALS = [1, 2, 4, 8, 16];

// ---------------- persistence ----------------
export async function loadState(uid: string): Promise<UserState> {
  const raw = await loadStateRaw<UserState>(uid);
  return { ...emptyState(), ...(raw || {}) };
}
export async function saveState(uid: string, st: UserState) {
  // keep chat bounded
  if (st.chat.length > 200) st.chat = st.chat.slice(-200);
  await saveStateRaw(uid, st);
}

export function today(st: UserState) {
  return todayIn(st.profile?.tz || "America/New_York");
}

// ---------------- helpers ----------------
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function lastAttemptByQ(st: UserState): Record<string, Attempt> {
  const m: Record<string, Attempt> = {};
  for (const a of st.attempts) m[a.q] = a;
  return m;
}

export const isCase = (q: Question) => Boolean(q.patient);

// ---------------- analytics ----------------
type Agg = { n: number; c: number; ms: number; hiWrong: number; loRight: number };
const agg = (): Agg => ({ n: 0, c: 0, ms: 0, hiWrong: 0, loRight: 0 });
function add(a: Agg, x: Attempt) {
  a.n++;
  if (x.c) a.c++;
  a.ms += Math.min(x.ms, 300000);
  if (!x.c && x.cf === 3) a.hiWrong++;
  if (x.c && x.cf === 1) a.loRight++;
}
const acc = (a: Agg) => (a.n ? a.c / a.n : 0);

export type Analysis = ReturnType<typeof analyze>;

export function analyze(st: UserState, qmap: Record<string, Question>) {
  const byTopic: Record<string, Agg> = {};
  const byFk: Record<string, Agg> = {};
  const byCc: Record<string, Agg> = {};
  const bySkill: Record<string, Agg> = {};
  const byFormat = { case: agg(), standalone: agg() };
  const byDay: Record<string, Agg> = {};
  const total = agg();
  const tz = st.profile?.tz || "America/New_York";

  // recency: use last 60 attempts per FK and last 30 per topic for "current" accuracy
  const recentFk: Record<string, Attempt[]> = {};
  const recentTopic: Record<string, Attempt[]> = {};

  for (const a of st.attempts) {
    const q = qmap[a.q];
    if (!q) continue;
    add(total, a);
    add((byTopic[q.topic] ||= agg()), a);
    add((byFk[q.fk] ||= agg()), a);
    add((byCc[q.cc] ||= agg()), a);
    add((bySkill[q.skill] ||= agg()), a);
    add(isCase(q) ? byFormat.case : byFormat.standalone, a);
    add((byDay[todayIn(tz, new Date(a.at))] ||= agg()), a);
    (recentFk[q.fk] ||= []).push(a);
    (recentTopic[q.topic] ||= []).push(a);
  }

  // shrunk accuracy toward a pessimistic prior (unknown = weak)
  const PRIOR = 0.45, K = 6;
  const shrunk = (list: Attempt[] | undefined, take: number) => {
    const l = (list || []).slice(-take);
    const c = l.filter((x) => x.c).length;
    return (c + PRIOR * K) / (l.length + K);
  };

  const fkCurrent = Object.fromEntries(FK_AREAS.map((f) => [f.id, shrunk(recentFk[f.id], 60)]));
  const topicCurrent = Object.fromEntries(TOPICS.map((t) => [t.id, shrunk(recentTopic[t.id], 30)]));
  const wsum = FK_AREAS.reduce((s, f) => s + f.weight, 0);
  const weightedAcc = FK_AREAS.reduce((s, f) => s + f.weight * fkCurrent[f.id], 0) / wsum;
  const masteredCount = Object.keys(st.mastered).filter((k) => TOPIC_BY_ID[k]).length;
  const coverage = masteredCount / TOPICS.length;
  // readiness: mostly current weighted accuracy, with credit for curriculum completion
  const readiness = Math.round(100 * (0.8 * weightedAcc + 0.2 * coverage));
  // Estimated pass likelihood. JCNDE does not publish a raw-score cut; we assume ~65%
  // correct on board-style items is around the scale-75 cut. Treat as a coaching estimate.
  const passLikelihood = Math.round(100 / (1 + Math.exp(-(weightedAcc * 100 - 65) / 4)) * (0.5 + 0.5 * Math.min(1, coverage + 0.2)));

  // streak
  const dates = new Set(Object.entries(st.days).filter(([, d]) => d.answered > 0).map(([k]) => k));
  let streak = 0;
  let cursor = todayIn(tz);
  if (!dates.has(cursor)) cursor = addDays(cursor, -1);
  while (dates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  const minutes = Object.values(st.days).reduce((s, d) => s + (d.minutes || 0), 0);

  // patterns
  const patterns: string[] = [];
  const nonTerm = agg();
  for (const [k, v] of Object.entries(bySkill)) if (k !== "terminology") { nonTerm.n += v.n; nonTerm.c += v.c; }
  const term = bySkill["terminology"];
  if (term && term.n >= 6 && nonTerm.n >= 10 && acc(term) < acc(nonTerm) - 0.12)
    patterns.push(`Knows the concept but misses exact terminology: ${Math.round(acc(term) * 100)}% on terminology items vs ${Math.round(acc(nonTerm) * 100)}% on others.`);
  if (total.n >= 20 && total.hiWrong / Math.max(1, total.n - total.c) > 0.3)
    patterns.push(`Confident misconceptions: ${total.hiWrong} answers marked "sure" were wrong. These are false beliefs, not gaps. Review them first.`);
  if (total.n >= 20 && total.loRight / Math.max(1, total.c) > 0.25)
    patterns.push(`Shaky knowledge: ${total.loRight} correct answers were guesses. Treat those topics as not yet mastered.`);
  if (byFormat.case.n >= 8 && byFormat.standalone.n >= 15 && acc(byFormat.case) < acc(byFormat.standalone) - 0.1)
    patterns.push(`Case-based items are weaker (${Math.round(acc(byFormat.case) * 100)}%) than standalone (${Math.round(acc(byFormat.standalone) * 100)}%). Read the patient box first: meds, vitals, history.`);
  const calc = bySkill["calculation"];
  if (calc && calc.n >= 4 && acc(calc) < 0.6) patterns.push(`Calculation items (doses, stats) at ${Math.round(acc(calc) * 100)}%. Write the formula out every time.`);
  if (total.n >= 30 && total.ms / total.n > SECONDS_PER_ITEM * 1000 * 1.15)
    patterns.push(`Pace: averaging ${Math.round(total.ms / total.n / 1000)} s per item vs ${SECONDS_PER_ITEM} s on the real exam.`);

  return {
    total, byTopic, byFk, byCc, bySkill, byFormat, byDay,
    fkCurrent, topicCurrent, weightedAcc, coverage, readiness, passLikelihood,
    streak, minutes, patterns, masteredCount,
  };
}

export const heat = (v: number | undefined, n = 1) => (n === 0 || v === undefined ? "none" : v >= 0.8 ? "green" : v >= 0.65 ? "yellow" : "red");

// ---------------- plan ----------------
export type PlanDay = {
  date: string;
  kind: "diagnostic" | "study" | "checkpoint" | "mock" | "drill" | "final" | "exam" | "past";
  topics: string[];
  label: string;
};

export function nextTopics(st: UserState): string[] {
  return TOPICS.filter((t) => !st.mastered[t.id]).map((t) => t.id);
}

export function currentTopic(st: UserState): string | null {
  return nextTopics(st)[0] ?? null;
}

export function buildPlan(st: UserState) {
  const p = st.profile!;
  const t = today(st);
  const exam = p.examDate;
  const daysLeft = Math.max(0, diffDays(t, exam));
  const remaining = nextTopics(st);
  const diagDone = Boolean(st.diagnosticSetId && st.sets[st.diagnosticSetId]?.completedAt);

  const special: Record<string, PlanDay["kind"]> = {};
  const mockOffsets = daysLeft >= 14 ? [12, 7, 3] : daysLeft >= 7 ? [6, 3, 2] : daysLeft >= 4 ? [3, 2] : [];
  const mockDates = mockOffsets.map((o) => addDays(exam, -o));
  const doneMocks = Object.values(st.sets).filter((s) => s.mode === "mock" && s.completedAt).length;
  mockDates.slice(0, Math.max(0, mockDates.length)).forEach((d) => (special[d] = "mock"));
  if (daysLeft >= 2) special[addDays(exam, -1)] = "final";
  // weekly checkpoints, counted from start date
  for (let i = 7; i < 400; i += 7) {
    const d = addDays(p.startDate, i);
    if (diffDays(d, exam) <= 0) break;
    if (diffDays(t, d) >= 0 && !special[d]) special[d] = "checkpoint";
  }

  const days: PlanDay[] = [];
  const studyDates: string[] = [];
  for (let i = 0; i <= daysLeft; i++) {
    const d = addDays(t, i);
    if (d === exam) days.push({ date: d, kind: "exam", topics: [], label: "INBDE exam day (target)" });
    else if (i === 0 && !diagDone) days.push({ date: d, kind: "diagnostic", topics: [], label: "Diagnostic exam + first lesson" });
    else if (special[d]) days.push({ date: d, kind: special[d], topics: [], label: "" });
    else {
      days.push({ date: d, kind: "study", topics: [], label: "" });
      studyDates.push(d);
    }
  }

  // reserve ~20% of study days (min 2) at the end for exam-mode weak-area drilling
  const reserve = studyDates.length >= 6 ? Math.max(2, Math.round(studyDates.length * 0.2)) : 0;
  const teachDates = studyDates.slice(0, studyDates.length - reserve);
  const drillDates = new Set(studyDates.slice(studyDates.length - reserve));
  const perDayNeeded = teachDates.length ? remaining.length / teachDates.length : Infinity;
  const capacity = p.hoursPerDay >= 5 ? 3 : p.hoursPerDay >= 3 ? 2 : 1; // topics/day sustainable
  const perDay = Math.max(1, Math.min(capacity, Math.ceil(perDayNeeded)));

  let idx = 0;
  // diagnostic day also starts the first topic
  const diagDay = days.find((d) => d.kind === "diagnostic");
  if (diagDay && remaining[0]) { diagDay.topics = [remaining[0]]; idx = 1; }
  for (const d of days) {
    if (d.kind !== "study") continue;
    if (drillDates.has(d.date) && idx >= remaining.length) {
      d.kind = "drill";
      d.label = "Exam mode: timed mixed block + weak-area drilling";
      continue;
    }
    d.topics = remaining.slice(idx, idx + perDay);
    idx += d.topics.length;
    if (!d.topics.length) { d.kind = "drill"; d.label = "Exam mode: timed mixed block + weak-area drilling"; }
    else d.label = d.topics.map((x) => TOPIC_BY_ID[x].name).join(" + ");
  }
  for (const d of days) {
    if (d.kind === "checkpoint") d.label = "Weekly checkpoint: timed mixed exam + professor's review";
    if (d.kind === "mock") d.label = "Full mock exam (timed)";
    if (d.kind === "final") d.label = "Final light review. Rest, sleep, logistics.";
  }

  const unscheduled = remaining.slice(idx);
  // projected completion at sustainable capacity
  const daysNeeded = Math.ceil(remaining.length / capacity);
  const projectedTeachEnd = addDays(t, daysNeeded + Math.floor(daysNeeded / 7)); // + checkpoints
  const recommendedExam = addDays(projectedTeachEnd, 10); // + mocks & drilling
  const onTrack = unscheduled.length === 0 && perDayNeeded <= capacity;

  return { days, daysLeft, perDay, capacity, unscheduled, onTrack, recommendedExam, doneMocks, mockDates };
}

// ---------------- set builders ----------------
function pickWeighted(pool: Question[], n: number, st: UserState, preferUnseen = true): Question[] {
  const last = lastAttemptByQ(st);
  const scored = pool.map((q) => {
    const a = last[q.id];
    let s = Math.random();
    if (!a) s += preferUnseen ? 2 : 0;
    else if (!a.c) s += 1.5;
    return { q, s };
  });
  return scored.sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.q);
}

export function buildDiagnostic(all: Question[]): string[] {
  // 2 per topic (one case-style when available) → ~64 items, every FK and CC area covered
  const ids: string[] = [];
  for (const t of TOPICS) {
    const pool = shuffle(all.filter((q) => q.topic === t.id && q.source !== "generated"));
    const casePick = pool.find((q) => isCase(q) && q.difficulty >= 2) || pool.find(isCase);
    const other = pool.find((q) => q !== casePick && q.difficulty === 2) || pool.find((q) => q !== casePick);
    for (const q of [casePick, other]) if (q && !ids.includes(q.id)) ids.push(q.id);
  }
  return shuffle(ids);
}

export function buildWarmup(st: UserState, all: Question[], t: string, catchUp: boolean): string[] {
  const size = catchUp ? 15 : 10;
  const qmap = Object.fromEntries(all.map((q) => [q.id, q]));
  const due = Object.entries(st.srs)
    .filter(([id, c]) => c.due <= t && qmap[id])
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([id]) => id);
  const picks = due.slice(0, Math.ceil(size * 0.7));
  // yesterday's topic(s)
  const yesterday = st.days[addDays(t, -1)]?.topic;
  const recentTopics = [yesterday, ...Object.entries(st.mastered).sort((a, b) => b[1].date.localeCompare(a[1].date)).map(([k]) => k)].filter(Boolean) as string[];
  for (const topic of recentTopics) {
    if (picks.length >= size) break;
    const pool = all.filter((q) => q.topic === topic && !picks.includes(q.id));
    for (const q of pickWeighted(pool, 2, st, false)) if (picks.length < size) picks.push(q.id);
  }
  // weakest seen topics
  if (picks.length < size) {
    const last = lastAttemptByQ(st);
    const wrong = all.filter((q) => last[q.id] && !last[q.id].c && !picks.includes(q.id));
    for (const q of shuffle(wrong)) if (picks.length < size) picks.push(q.id);
  }
  return shuffle(picks);
}

export function buildTopicQuiz(st: UserState, all: Question[], topic: string, size = 20): string[] {
  const pool = all.filter((q) => q.topic === topic);
  return pickWeighted(pool, size, st).map((q) => q.id);
}

export function buildMixed(st: UserState, all: Question[], n: number, opts: { onlyCovered?: boolean; preferUnseen?: boolean; caseShare?: number } = {}): string[] {
  const coveredTopics = new Set([...Object.keys(st.mastered), ...st.attempts.map((a) => all.find((q) => q.id === a.q)?.topic).filter(Boolean) as string[]]);
  let pool = opts.onlyCovered && coveredTopics.size >= 4 ? all.filter((q) => coveredTopics.has(q.topic)) : all;
  if (pool.length < n) pool = all;
  // allocate by FK weight
  const out: Question[] = [];
  const caseTarget = Math.round(n * (opts.caseShare ?? 0.4));
  for (const f of FK_AREAS) {
    const k = Math.round((n * f.weight) / 100);
    out.push(...pickWeighted(pool.filter((q) => q.fk === f.id && !out.includes(q)), k, st, opts.preferUnseen ?? true));
  }
  if (out.length < n) out.push(...pickWeighted(pool.filter((q) => !out.includes(q)), n - out.length, st));
  let sel = out.slice(0, n);
  // ensure case share
  const cases = sel.filter(isCase).length;
  if (cases < caseTarget) {
    const extra = pickWeighted(pool.filter((q) => isCase(q) && !sel.includes(q)), caseTarget - cases, st);
    const standalones = sel.filter((q) => !isCase(q));
    sel = [...sel.filter(isCase), ...extra, ...standalones.slice(0, n - sel.filter(isCase).length - extra.length)];
  }
  // standalone first, then case section (mirrors exam structure)
  return [...shuffle(sel.filter((q) => !isCase(q))), ...shuffle(sel.filter(isCase))].map((q) => q.id);
}

export function newSet(st: UserState, mode: Mode, qids: string[], extra: Partial<QuizSet> = {}): QuizSet {
  const id = `${mode}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const set: QuizSet = { id, mode, qids, startedAt: Date.now(), answers: {}, ...extra };
  st.sets[id] = set;
  // keep only last 60 sets' detail
  const ids = Object.keys(st.sets);
  if (ids.length > 80) {
    for (const old of ids.sort((a, b) => st.sets[a].startedAt - st.sets[b].startedAt).slice(0, ids.length - 80)) {
      if (old !== st.diagnosticSetId) delete st.sets[old];
    }
  }
  return set;
}

export function openSet(st: UserState, mode: Mode, topic?: string): QuizSet | undefined {
  return Object.values(st.sets)
    .filter((s) => s.mode === mode && !s.completedAt && (topic ? s.topic === topic : true))
    .sort((a, b) => b.startedAt - a.startedAt)[0];
}

// ---------------- recording ----------------
export function touchDay(st: UserState, t: string) {
  return (st.days[t] ||= { date: t, minutes: 0, answered: 0, correct: 0, steps: {} });
}

export function recordAnswer(st: UserState, set: QuizSet, q: Question, ch: number, ms: number, cf: 1 | 2 | 3 | undefined) {
  const t = today(st);
  if (set.answers[q.id]) return; // idempotent
  const correct = ch === q.answer;
  set.answers[q.id] = { ch, ms, cf };
  st.attempts.push({ q: q.id, c: correct, ch, ms, cf, m: set.mode, at: Date.now(), set: set.id });
  const day = touchDay(st, t);
  day.answered++;
  if (correct) day.correct++;
  day.minutes += Math.min(ms, 300000) / 60000;
  st.lastActive = t;

  // spaced repetition: misses (and lucky guesses) enter the queue until answered right repeatedly
  const card = st.srs[q.id];
  if (!correct || cf === 1) {
    st.srs[q.id] = { box: 0, due: addDays(t, 1), lapses: (card?.lapses || 0) + (correct ? 0 : 1) };
  } else if (card) {
    const box = card.box + 1;
    if (box >= SRS_INTERVALS.length) delete st.srs[q.id];
    else st.srs[q.id] = { ...card, box, due: addDays(t, SRS_INTERVALS[box]) };
  }
  return correct;
}

export function scoreSet(set: QuizSet, qmap: Record<string, Question>): SetResult {
  const r: SetResult = { total: set.qids.length, correct: 0, pct: 0, byFk: {}, byCc: {}, byTopic: {} };
  for (const id of set.qids) {
    const q = qmap[id];
    if (!q) continue;
    const a = set.answers[id];
    const ok = a ? a.ch === q.answer : false;
    if (ok) r.correct++;
    for (const [bucket, key] of [[r.byFk, q.fk], [r.byCc, q.cc], [r.byTopic, q.topic]] as const) {
      const b = (bucket[key] ||= { n: 0, c: 0 });
      b.n++;
      if (ok) b.c++;
    }
  }
  r.pct = r.total ? Math.round((100 * r.correct) / r.total) : 0;
  return r;
}

export function completeSet(st: UserState, set: QuizSet, qmap: Record<string, Question>) {
  // unanswered items in timed exams count as wrong attempts
  for (const id of set.qids) {
    if (!set.answers[id] && qmap[id] && ["checkpoint", "mock", "diagnostic"].includes(set.mode)) {
      recordAnswer(st, set, qmap[id], -1, 0, undefined);
    }
  }
  set.completedAt = Date.now();
  set.result = scoreSet(set, qmap);
  const t = today(st);
  const day = touchDay(st, t);
  if (set.mode === "warmup" || set.mode === "catchup") day.steps.warmup = true;
  if (set.mode === "lesson" && set.topic) {
    day.steps.quiz = true;
    day.topic = set.topic;
    (st.topicScores[set.topic] ||= []).push(set.result.pct);
    if (set.result.pct >= MASTERY_PCT) st.mastered[set.topic] = { date: t, pct: set.result.pct };
  }
  if (set.mode === "diagnostic") st.diagnosticSetId = set.id;
  return set.result;
}

export function missedInSet(set: QuizSet, qmap: Record<string, Question>) {
  return set.qids.filter((id) => qmap[id] && set.answers[id]?.ch !== qmap[id].answer).map((id) => qmap[id]);
}

export function progressSummary(st: UserState, an: Analysis) {
  const p = st.profile;
  const weakTopics = TOPICS.filter((t) => an.byTopic[t.id]?.n)
    .sort((a, b) => an.topicCurrent[a.id] - an.topicCurrent[b.id])
    .slice(0, 6)
    .map((t) => `${t.name} ${Math.round(an.topicCurrent[t.id] * 100)}%`);
  const fk = FK_AREAS.map((f) => `${f.id} ${an.byFk[f.id]?.n ? Math.round(acc(an.byFk[f.id]) * 100) + "%" : "untested"}`).join(", ");
  const cc = CC_AREAS.map((c) => `${c.id} ${an.byCc[c.id]?.n ? Math.round(acc(an.byCc[c.id]) * 100) + "%" : "untested"}`).join(", ");
  return [
    `Student: ${p?.name || "student"}. Target exam date ${p?.examDate} (${p?.examBooked ? "booked" : "not booked yet"}), ${p?.hoursPerDay} h/day.`,
    `Questions answered: ${an.total.n}, accuracy ${Math.round(acc(an.total) * 100)}%. Readiness ${an.readiness}%. Estimated pass likelihood ${an.passLikelihood}%.`,
    `Topics mastered (≥80% lesson quiz): ${Object.keys(st.mastered).map((k) => TOPIC_BY_ID[k]?.name).filter(Boolean).join(", ") || "none yet"}.`,
    `Current topic: ${TOPIC_BY_ID[currentTopic(st) || ""]?.name || "all topics mastered"}.`,
    `Weakest topics: ${weakTopics.join("; ") || "not enough data"}.`,
    `FK accuracy: ${fk}.`,
    `Clinical content accuracy: ${cc}.`,
    `Patterns: ${an.patterns.join(" ") || "none detected yet"}.`,
    `Known weak spots from earlier self-study (to re-test): periodontitis staging vs grading, OSCC most common site, mucocele vs ranula sites, candidiasis types, N vs M in TNM, erythroplakia as highest-risk lesion, exact terminology under pressure.`,
  ].join("\n");
}
