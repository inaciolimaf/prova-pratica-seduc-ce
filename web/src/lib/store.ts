import type { Evaluation } from "../api/models";
import type { DrillId, Verdict } from "../api/models";
import { storage } from "./storage";

/**
 * The candidate's own data, kept in this browser only (legacy `ensaio-seduc-ce-v1`, now versioned). Read
 * once per screen mount; a write replaces the whole object. A corrupt or old copy is ignored: fresh state.
 */
export const STORE_KEY = "ensaio-seduc-ce";
export const STORE_VERSION = 1;
export const MAX_HISTORY = 50;

/** The seven steps of "Primeiros passos", in order. A saved check of an unknown id is dropped. */
export const STARTING_STEP_IDS = ["explain", "choose", "study", "model", "plan", "drills", "lesson"] as const;
export type StartingStepId = (typeof STARTING_STEP_IDS)[number];

/** The last result of a drill, kept per drill (the screen "Treinos" shows it). */
export interface DrillRecord {
  when: string;
  verdict: Verdict;
  nextTry: string;
  durationSec: number;
}

export interface PlanFields {
  objectives: string;
  content: string;
  methodology: string;
  assessment: string;
  references: string;
}

export interface QuestionSlot {
  who: string;
  question: string;
  answer: string;
}

export interface HistoryEntry {
  when: string;
  subject: string;
  theme: string;
  score: number;
  pedagogical: number;
  specific: number;
  focus: string;
}

export interface RehearsalState {
  subject: string;
  /** "Tema 3 (2018)" or "Tópico 5 do programa 2026"; empty until a theme is drawn or typed. */
  themeLabel: string;
  /** The theme text, as the candidate may edit it. */
  theme: string;
  cut: string;
  plan: PlanFields;
  transcript: string;
  questions: QuestionSlot[];
  showTimer: boolean;
  beep15: boolean;
  durationSec: number | null;
  history: HistoryEntry[];
  /** The panel's last evaluation, kept so that a reload does not lose the result shown on the screen. */
  lastEvaluation: Evaluation | null;
  /** Checked steps of "Primeiros passos". Added after version 1: a copy without it starts with none checked. */
  startingDone: StartingStepId[];
  /** The last feedback of each drill. Added after version 1: a copy without it has none. */
  drillResults: Partial<Record<DrillId, DrillRecord>>;
}

export const EMPTY_PLAN: PlanFields = {
  objectives: "",
  content: "",
  methodology: "",
  assessment: "",
  references: "",
};

/** The fields that belong to one theme's rehearsal result: cleared when the theme changes. */
export const RESULT_RESET = {
  lastEvaluation: null,
  questions: [],
  transcript: "",
  durationSec: null,
} satisfies Partial<RehearsalState>;

export const DEFAULT_SUBJECT = "Língua Portuguesa";

export function freshState(): RehearsalState {
  return {
    subject: DEFAULT_SUBJECT,
    themeLabel: "",
    theme: "",
    cut: "",
    plan: { ...EMPTY_PLAN },
    transcript: "",
    questions: [],
    showTimer: false,
    beep15: false,
    durationSec: null,
    history: [],
    lastEvaluation: null,
    startingDone: [],
    drillResults: {},
  };
}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

const PLAN_KEYS: (keyof PlanFields)[] = ["objectives", "content", "methodology", "assessment", "references"];

function parsePlan(raw: unknown): PlanFields | null {
  if (!isObject(raw) || !PLAN_KEYS.every((key) => isString(raw[key]))) return null;
  return Object.fromEntries(PLAN_KEYS.map((key) => [key, raw[key]])) as unknown as PlanFields;
}

function parseQuestions(raw: unknown): QuestionSlot[] | null {
  if (!Array.isArray(raw)) return null;
  const slots = raw.map((item) =>
    isObject(item) && isString(item.who) && isString(item.question) && isString(item.answer)
      ? { who: item.who, question: item.question, answer: item.answer }
      : null,
  );
  return slots.every((slot): slot is QuestionSlot => slot !== null) ? slots : null;
}

function parseHistoryEntry(item: unknown): HistoryEntry | null {
  if (!isObject(item)) return null;
  const ok =
    isString(item.when) &&
    isString(item.subject) &&
    isString(item.theme) &&
    isString(item.focus) &&
    isNumber(item.score) &&
    isNumber(item.pedagogical) &&
    isNumber(item.specific);
  if (!ok) return null;
  return {
    when: item.when as string,
    subject: item.subject as string,
    theme: item.theme as string,
    score: item.score as number,
    pedagogical: item.pedagogical as number,
    specific: item.specific as number,
    focus: item.focus as string,
  };
}

function parseHistory(raw: unknown): HistoryEntry[] | null {
  if (!Array.isArray(raw)) return null;
  const entries = raw.map(parseHistoryEntry);
  return entries.every((entry): entry is HistoryEntry => entry !== null)
    ? entries.slice(0, MAX_HISTORY)
    : null;
}

const VERDICTS: Verdict[] = ["bom", "quase", "refazer"];
const isStartingStep = (value: unknown): value is StartingStepId =>
  STARTING_STEP_IDS.includes(value as StartingStepId);

/**
 * The fields added after version 1 are read leniently: a missing or wrong one gets its default, so an old copy
 * still loads and a bad value cannot make the whole copy fresh.
 */
export function parseStartingDone(raw: unknown): StartingStepId[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter(isStartingStep))];
}

function parseDrillRecord(raw: unknown): DrillRecord | null {
  if (!isObject(raw)) return null;
  const ok =
    isString(raw.when) &&
    isString(raw.nextTry) &&
    isNumber(raw.durationSec) &&
    VERDICTS.includes(raw.verdict as Verdict);
  if (!ok) return null;
  return {
    when: raw.when as string,
    verdict: raw.verdict as Verdict,
    nextTry: raw.nextTry as string,
    durationSec: raw.durationSec as number,
  };
}

const DRILL_KEYS: DrillId[] = ["intro", "concept", "closing", "answer"];

export function parseDrillResults(raw: unknown): Partial<Record<DrillId, DrillRecord>> {
  if (!isObject(raw)) return {};
  const out: Partial<Record<DrillId, DrillRecord>> = {};
  for (const key of DRILL_KEYS) {
    const record = parseDrillRecord(raw[key]);
    if (record) out[key] = record;
  }
  return out;
}

/** Every field checked; a single wrong one makes the whole copy invalid (the caller starts fresh). */
export function parseState(raw: unknown): RehearsalState | null {
  if (!isObject(raw)) return null;
  const plan = parsePlan(raw.plan);
  const questions = parseQuestions(raw.questions);
  const history = parseHistory(raw.history);
  const ok =
    isString(raw.subject) &&
    isString(raw.themeLabel) &&
    isString(raw.theme) &&
    isString(raw.cut) &&
    plan !== null &&
    isString(raw.transcript) &&
    questions !== null &&
    isBoolean(raw.showTimer) &&
    isBoolean(raw.beep15) &&
    (raw.durationSec === null || isNumber(raw.durationSec)) &&
    history !== null &&
    // A copy saved before this field has none: that is fresh, not corrupt.
    (raw.lastEvaluation === undefined || raw.lastEvaluation === null || isObject(raw.lastEvaluation));
  if (!ok) return null;
  return {
    subject: raw.subject as string,
    themeLabel: raw.themeLabel as string,
    theme: raw.theme as string,
    cut: raw.cut as string,
    plan,
    transcript: raw.transcript as string,
    questions,
    showTimer: raw.showTimer as boolean,
    beep15: raw.beep15 as boolean,
    durationSec: raw.durationSec as number | null,
    history,
    lastEvaluation: isObject(raw.lastEvaluation) ? (raw.lastEvaluation as unknown as Evaluation) : null,
    startingDone: parseStartingDone(raw.startingDone),
    drillResults: parseDrillResults(raw.drillResults),
  };
}

/**
 * The signed-in person whose copy the screens read and write. The route guard sets it (`openStoreFor`); with no
 * owner (signed out, or a test that did not set one) nothing is read or written: fresh state, no save.
 */
let owner: string | null = null;

/** The localStorage key of one person's copy: two people on the same computer do not mix their drafts. */
export function storeKeyFor(userId: string | number): string {
  return `${STORE_KEY}:${userId}`;
}

export function setStoreOwner(userId: string | number | null): void {
  owner = userId === null ? null : String(userId);
}

/**
 * Makes `userId` the owner and adopts the old un-namespaced copy (`STORE_KEY`, written before accounts existed) into
 * that person's key, once: the first person who signs in on this browser takes it, and the old key is removed.
 */
export function openStoreFor(userId: string | number): void {
  owner = String(userId);
  storage.adopt(STORE_KEY, storeKeyFor(userId));
}

export function loadState(): RehearsalState {
  if (owner === null) return freshState();
  return storage.read(storeKeyFor(owner), STORE_VERSION, parseState) ?? freshState();
}

export function saveState(state: RehearsalState): void {
  if (owner === null) return;
  storage.write(storeKeyFor(owner), STORE_VERSION, state);
}
