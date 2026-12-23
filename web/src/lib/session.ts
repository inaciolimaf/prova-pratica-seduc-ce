/**
 * Session rules that do not touch the React tree: where the sign-in screen sends the person, which `voltar` path
 * is safe to return to, and how long a rate limit lasts in words. Pure, so the tests need no browser.
 */

export const LOGIN_PATH = "/entrar";
export const CHANGE_PASSWORD_PATH = "/trocar-senha";

/** The `/entrar` address with the page to return to after signing in (`voltar`). */
export function loginUrl(returnTo: string): string {
  return `${LOGIN_PATH}?voltar=${encodeURIComponent(returnTo)}`;
}

const ORIGIN = "http://app.test";

/** A character below 0x20 (tab, newline, NUL): browsers strip some of them from a URL, so the path is refused. */
function hasControlCharacter(text: string): boolean {
  return [...text].some((char) => char.charCodeAt(0) < 0x20);
}

/**
 * The `voltar` of the sign-in screen, when it is a path of this app: a relative path on this origin. Anything else
 * (another host, `//host`, `/\host`, a scheme, no leading slash, the sign-in screen itself) is refused: `null`.
 */
export function safeReturnPath(voltar: string | undefined): string | null {
  if (!voltar || !voltar.startsWith("/")) return null;
  if (voltar.startsWith("//") || voltar.includes("\\") || hasControlCharacter(voltar)) return null;
  let url: URL;
  try {
    url = new URL(voltar, ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== ORIGIN) return null;
  if (url.pathname === LOGIN_PATH) return null;
  return `${url.pathname}${url.search}`;
}

/** "30 segundos" or "2 minutos" (rounded up): the wait a `Retry-After` header asks for. */
export function waitText(seconds: number): string {
  const wait = Math.max(1, Math.ceil(seconds));
  if (wait < 60) return `${wait} ${wait === 1 ? "segundo" : "segundos"}`;
  const minutes = Math.ceil(wait / 60);
  return `${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
}

/**
 * Paths whose 401 is part of their own flow: the guard answers `me`, a wrong password answers `login`, and a wrong
 * current password answers `password` (the person stays on the form and reads the message).
 */
const FLOW_401 = ["/api/auth/me", "/api/auth/login", "/api/auth/password"];

/** Whether a 401 on `path` (seen while on `currentPath`) should send the person to the sign-in screen. */
export function sendsToLogin(path: string, currentPath: string): boolean {
  if (currentPath === LOGIN_PATH) return false;
  return !FLOW_401.includes(path);
}
