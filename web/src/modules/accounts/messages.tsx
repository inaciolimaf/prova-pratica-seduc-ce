import { ApiError, errorMessage } from "../../api/client";
import { Callout } from "../../components/ui";
import { waitText } from "../../lib/session";

/** What the sign-in screen tells the person for a failed sign-in, in words they can act on. */
export function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "E-mail ou senha incorretos. Confira e tente de novo.";
    if (error.status === 403) return "Esta conta está desativada. Fale com o administrador.";
    if (error.status === 429) {
      return `Muitas tentativas. Espere ${waitText(error.retryAfter ?? 60)} e tente de novo.`;
    }
  }
  return errorMessage(error);
}

/** The shared red alert of a form, linked to the screen by `role="alert"`. */
export function FormAlert({ message }: { message: string }) {
  return (
    <Callout tone="red" role="alert">
      <p>{message}</p>
    </Callout>
  );
}
