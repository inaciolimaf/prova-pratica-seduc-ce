import type { ProblemDetails } from "./models";

/**
 * An answer that is not 2xx. `detail` is the Portuguese text the API sent, when it sent one. `kind` is the stable
 * name of the error (the problem's `type`, for example `not-generated`), when the API sent one.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string | undefined,
    readonly kind: string | undefined = undefined,
  ) {
    super(detail ?? `HTTP ${status}`);
    this.name = "ApiError";
  }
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
  return new ApiError(response.status, detail, kind);
}

/** A JSON request. Throws `ApiError` for a non-2xx answer; a network failure throws the `TypeError` of `fetch`. */
export async function requestJson<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(path, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) throw await readProblem(response);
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
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw await readProblem(response);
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
