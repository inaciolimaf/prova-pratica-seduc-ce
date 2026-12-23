/**
 * A typed fake of the one `fetch` the app makes (`src/api/client.ts`). Routes are keyed by method and path
 * (`POST /api/panel/questions`), typed against the API shapes, so a renamed field fails the compile of the test.
 * A call with no canned answer gets a 404 and fails the test (`setup.ts`): nothing is answered silently.
 */
import { vi } from "vitest";
import type {
  CuratedReference,
  DrillFeedback,
  DrillQuestion,
  ModelLesson,
  PlanStepSuggestion,
  StudyGuide,
} from "../../src/api/models";
import type { Evaluation, PanelQuestion, PromptResponse, Stats2018Row, Subject } from "../../src/api/models";
import { ACCOUNT, STATS, SUBJECTS } from "./data";
import type { Account, AdminUser } from "../../src/api/accounts-types";

export type Call = { method: string; path: string; body: unknown };

/** The 404 of a topic whose text has not been generated yet (the kind `not-generated`). */
export function notGenerated(): HttpFailure {
  return new HttpFailure(404, {
    type: "not-generated",
    title: "Ainda não gerado",
    status: 404,
    detail: "Ainda não gerado.",
  });
}

/** An error answer: the status and the `problem+json` body the API sends. */
export class HttpFailure {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {}
}

/** `fail(503, "A banca IA…")`: an RFC 9457 problem with the `detail` the screen shows. */
export function fail(status: number, detail: string): HttpFailure {
  return new HttpFailure(status, { type: "about:blank", title: "Erro", status, detail });
}

/** Streamed text answers come as a `Response` (see `streamed`), so the test controls the chunks. */
export function streamed(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

export interface Endpoints {
  "GET /api/subjects": Subject[];
  "GET /api/stats-2018": Stats2018Row[];
  "POST /api/panel/plan-review": string;
  "POST /api/panel/questions": PanelQuestion[];
  "POST /api/panel/evaluation": Evaluation;
  "POST /api/panel/evaluation-prompt": PromptResponse;
  "GET /api/topics/*/*/*/study": StudyGuide;
  "POST /api/topics/*/*/*/study": StudyGuide;
  "GET /api/topics/*/*/*/model-lesson": ModelLesson;
  "POST /api/topics/*/*/*/model-lesson": ModelLesson;
  "POST /api/coach/plan-step": PlanStepSuggestion;
  "GET /api/subjects/*/references": CuratedReference[];
  "POST /api/panel/drill-feedback": DrillFeedback;
  "POST /api/panel/drill-question": DrillQuestion;
  "GET /api/auth/me": Account;
  "POST /api/auth/login": Account;
  "POST /api/auth/logout": null;
  "POST /api/auth/password": null;
  "GET /api/admin/users": AdminUser[];
  "POST /api/admin/users": AdminUser;
  "PATCH /api/admin/users/*": AdminUser;
  "POST /api/admin/users/*/password": null;
}

export type EndpointKey = keyof Endpoints & string;
export type Reply<T> =
  | T
  | HttpFailure
  | Response
  | ((call: Call) => T | HttpFailure | Response | Promise<T | HttpFailure | Response>);
export type Routes = { [K in EndpointKey]?: Reply<Endpoints[K]> };

/** Routes every screen can ask for: the subjects and the 2018 statistics. */
const DEFAULTS: Routes = {
  "GET /api/subjects": SUBJECTS,
  "GET /api/stats-2018": STATS,
  // A signed-in person (not an admin, no forced change): the guard lets every screen through.
  "GET /api/auth/me": ACCOUNT,
};

/** Unanswered calls of the whole run: `setup.ts` fails the test that made one. */
const unanswered: string[] = [];
export function takeUnanswered(): string[] {
  return unanswered.splice(0);
}

export interface FakeApi {
  /** The `fetch` to install with `vi.stubGlobal("fetch", ...)`. */
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  /** Every call so far, or only those of one route. */
  calls: (key?: EndpointKey) => Call[];
}

export function fakeApi(routes: Routes = {}): FakeApi {
  const table: Routes = { ...DEFAULTS, ...routes };
  const log: Call[] = [];

  const answer = async (key: string | undefined, call: Call): Promise<Response> => {
    if (key === undefined) {
      unanswered.push(`${call.method} ${call.path}`);
      return json(404, {
        title: "Sem resposta de teste",
        status: 404,
        detail: `${call.method} ${call.path}`,
      });
    }
    const reply = table[key as EndpointKey] as Reply<unknown>;
    const value = await (typeof reply === "function" ? (reply as (c: Call) => unknown)(call) : reply);
    if (value instanceof HttpFailure) return json(value.status, value.body);
    if (value instanceof Response) return value;
    if (key === "POST /api/panel/plan-review") return streamed([String(value)]);
    return json(200, value);
  };

  const fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input.toString(), "http://app.test");
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : undefined;
    const call: Call = { method, path: url.pathname, body };
    log.push(call);
    const key = (Object.keys(table) as EndpointKey[]).find((k) => matches(k, method, url.pathname));
    return answer(key, call);
  };

  const calls = (key?: EndpointKey) =>
    key === undefined ? [...log] : log.filter((c) => matches(key, c.method, c.path));

  return { fetch: vi.fn(fetch) as FakeApi["fetch"], calls };
}

/** `*` in a key matches one whole path segment (a topic's subject, kind or index). */
function matches(key: string, method: string, path: string): boolean {
  const space = key.indexOf(" ");
  if (key.slice(0, space) !== method) return false;
  const want = key.slice(space + 1).split("/");
  const got = path.split("/");
  return want.length === got.length && want.every((part, i) => part === "*" || part === got[i]);
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
