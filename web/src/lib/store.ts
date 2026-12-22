import type { Evaluation } from "../api/models";
import { storage } from "./storage";

/**
 * The candidate's own data, kept in this browser only (legacy `ensaio-seduc-ce-v1`, now versioned). Read
 * once per screen mount; a write replaces the whole object. A corrupt or old copy is ignored: fresh state.
 */
export const STORE_KEY = "ensaio-seduc-ce";
export const STORE_VERSION = 1;
export const MAX_HISTORY = 50;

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
}

export const EMPTY_PLAN: PlanFields = {
  objectives: "",
  content: "",
  methodology: "",
  assessment: "",
  references: "",
};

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
  };
}

export function loadState(): RehearsalState {
  return storage.read(STORE_KEY, STORE_VERSION, parseState) ?? freshState();
}

export function saveState(state: RehearsalState): void {
  storage.write(STORE_KEY, STORE_VERSION, state);
}
