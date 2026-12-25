import { Written } from "../../components/board";

/**
 * A generated password on the board, in the hand face: it is a value the admin passes on to the person, so it is
 * written, not printed. The field keeps the same value for the copy button.
 */
export function PasswordHandout({ password }: { password: string }) {
  return (
    <Written label="Senha para passar à pessoa" ink="candidate">
      {password}
    </Written>
  );
}
