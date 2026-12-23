import { loginUrl, sendsToLogin } from "../lib/session";
import type { ProblemDetails } from "./models";

/**
 * An answer that is not 2xx. `detail` is the Portuguese text the API sent, when it sent one. `kind` is the stable
 * name of the error (the problem's `type`, for example `not-generated`), when the API sent one. `retryAfter` is the
 * seconds a `Retry-After` header asked for (a 429), when there is one.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string | undefined,
    readonly kind: string | undefined = undefined,
    readonly retryAfter: number | undefined = undefined,
  ) {
    super(detail ?? `HTTP ${status}`);
    this.name = "ApiError";
  }
}

/** Sent on every request: the API refuses a state-changing call that lacks it (a cross-site form cannot set it). */
export const SESSION_HEADERS = { "X-Requested-With": "ensaio" } as const;

/** Where a 401 sends the person. The app sets it to a full navigation; the tests replace it. */
let unauthorizedHandler: (target: string) => void = (target) => window.location.assign(target);

export function setUnauthorizedHandler(handler: (target: string) => void): void {
  unauthorizedHandler = handler;
}

/** A `fetch` with the session cookie and the CSRF header on every call. */
function send(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, {
    ...init,
    credentials: "include",
    headers: { ...(init.headers ?? {}), ...SESSION_HEADERS },
  });
}

function checkUnauthorized(path: string, response: Response): void {
  if (response.status !== 401) return;
  const here = window.location.pathname + window.location.search;
  if (sendsToLogin(path, window.location.pathname)) unauthorizedHandler(loginUrl(here));
}

const DEFAULT_DETAIL: Record<number, string> = {
  429: "Muitos pedidos seguidos. Espere um minuto e tente de novo.",
  502: "A resposta veio num formato inesperado. Clique de novo.",
  503: "A banca IA não está disponível agora. Tente de novo em instantes.",
};

/** Says what failed in Portuguese: the API's `detail` when there is one, else the status, else the network. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.detail) return error.detail;
    return DEFAULT_DETAIL[error.status] ?? `O servidor respondeu com erro ${error.status}. Tente de novo.`;
  }
  return "Não foi possível falar com o servidor. Verifique a conexão e tente de novo.";
}

async function readProblem(response: Response): Promise<ApiError> {
  let detail: string | undefined;
  let kind: string | undefined;
  try {
    const body = (await response.json()) as ProblemDetails;
    detail = typeof body.detail === "string" ? body.detail : undefined;
    kind = typeof body.type === "string" && body.type !== "about:blank" ? body.type : undefined;
  } catch {
    detail = undefined;
  }
  const seconds = Number(response.headers.get("Retry-After"));
  return new ApiError(
    response.status,
    detail,
    kind,
    Number.isFinite(seconds) && seconds > 0 ? seconds : undefined,
  );
}

/** A JSON request. Throws `ApiError` for a non-2xx answer; a network failure throws the `TypeError` of `fetch`. */
export async function requestJson<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await send(path, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    checkUnauthorized(path, response);
    throw await readProblem(response);
  }
  // A 204 (no content) has no body to read.
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** The server writes this marker, then the message, when the model fails after the stream has started. */
export const STREAM_ERROR_MARK = "[[ERRO]]";

/**
 * A text request whose answer streams: `onText` gets the whole text so far after each chunk, so the screen
 * shows it growing. Resolves with the full text.
 */
export async function requestStream(
  path: string,
  body: unknown,
  onText: (textSoFar: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const response = await send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    checkUnauthorized(path, response);
    throw await readProblem(response);
  }
  if (!response.body) {
    const text = await response.text();
    onText(text);
    return text;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    const failure = text.indexOf(STREAM_ERROR_MARK);
    if (failure >= 0) {
      await reader.cancel();
      onText(text.slice(0, failure));
      throw new ApiError(502, text.slice(failure + STREAM_ERROR_MARK.length).trim() || undefined);
    }
    // The tail may be the start of the marker: it is held back until the next chunk tells them apart.
    onText(text.slice(0, Math.max(0, text.length - (STREAM_ERROR_MARK.length - 1))));
  }
  text += decoder.decode();
  onText(text);
  return text;
}
