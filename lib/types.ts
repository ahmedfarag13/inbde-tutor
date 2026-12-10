import type { CC, FK } from "./blueprint";

export type Skill = "recall" | "application" | "terminology" | "calculation";

export type PatientBox = {
  age?: string;
  sex?: string;
  chiefComplaint?: string;
  history?: string;
  meds?: string;
  vitals?: string;
  findings?: string; // clinical, radiographic or photo description
};

export type Question = {
  id: string;
  topic: string;
  fk: FK;
  cc: CC;
  difficulty: 1 | 2 | 3;
  skill: Skill;
  patient?: PatientBox;
  stem: string;
  options: string[];
  answer: number;
  why: string[]; // one explanation per option (why right / why wrong)
  pearl?: string; // takeaway
  source?: "bank" | "generated";
};

export type Mode = "diagnostic" | "warmup" | "lesson" | "practice" | "review" | "checkpoint" | "mock" | "catchup";

export type Attempt = {
  q: string; // question id
  c: boolean; // correct
  ch: number; // chosen index (-1 = unanswered)
  ms: number; // time spent
  cf?: 1 | 2 | 3; // confidence: 1 guess, 2 unsure, 3 sure
  m: Mode;
  at: number; // epoch ms
  set?: string;
};

export type SrsCard = { box: number; due: string; lapses: number }; // due = yyyy-mm-dd

export type QuizSet = {
  id: string;
  mode: Mode;
  topic?: string;
  qids: string[];
  startedAt: number;
  timeLimitSec?: number;
  answers: Record<string, { ch: number; ms: number; cf?: 1 | 2 | 3 }>;
  completedAt?: number;
  label?: string;
  result?: SetResult;
};

export type SetResult = {
  total: number;
  correct: number;
  pct: number;
  byFk: Record<string, { n: number; c: number }>;
  byCc: Record<string, { n: number; c: number }>;
  byTopic: Record<string, { n: number; c: number }>;
  review?: string; // professor's written review
};

export type DayLog = {
  date: string;
  minutes: number;
  answered: number;
  correct: number;
  steps: { warmup?: boolean; lesson?: boolean; quiz?: boolean; debrief?: boolean };
  topic?: string;
  debrief?: string;
};

export type Profile = {
  name: string;
  examDate: string; // yyyy-mm-dd target
  examBooked: boolean;
  hoursPerDay: number;
  studyTimes: string[];
  startDate: string;
  tz: string;
};

export type UserState = {
  profile?: Profile;
  attempts: Attempt[];
  srs: Record<string, SrsCard>;
  mastered: Record<string, { date: string; pct: number }>; // topic id -> mastered
  topicScores: Record<string, number[]>; // lesson-quiz % history per topic
  sets: Record<string, QuizSet>;
  days: Record<string, DayLog>;
  diagnosticSetId?: string;
  lastActive?: string;
  chat: { role: "user" | "assistant"; content: string; at: number }[];
  notes: string[]; // professor's running notes on patterns
};

export const emptyState = (): UserState => ({
  attempts: [],
  srs: {},
  mastered: {},
  topicScores: {},
  sets: {},
  days: {},
  chat: [],
  notes: [],
});
