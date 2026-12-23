/** Pure rules of the admin's users screen: the new-user form and the row actions. */
import type { AdminUser, Account, UserRole } from "../../api/accounts-types";
import { passwordError } from "../../lib/password";

export interface NewUserValues {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const EMPTY_NEW_USER: NewUserValues = { name: "", email: "", password: "", role: "user" };

export type NewUserErrors = Partial<Record<keyof NewUserValues, string>>;

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Empty when the new account can be created; else one sentence for each field that is wrong. */
export function checkNewUser(values: NewUserValues): NewUserErrors {
  const errors: NewUserErrors = {};
  if (values.name.trim() === "") errors.name = "Informe o nome da pessoa.";
  if (!EMAIL_SHAPE.test(values.email.trim()))
    errors.email = "Informe um e-mail válido, como nome@exemplo.com.";
  const rule = passwordError(values.password);
  if (rule) errors.password = rule;
  return errors;
}

/** The admin's own row: he cannot deactivate or demote himself (the server refuses it too). */
export function isOwnRow(user: AdminUser, me: Account): boolean {
  return user.id === me.id;
}

/** Why the row's deactivate and role buttons are off, for a person's own row; `null` when they are on. */
export function selfLockReason(user: AdminUser, me: Account): string | null {
  return isOwnRow(user, me)
    ? "Você não pode desativar nem rebaixar a sua própria conta. Peça a outro administrador, se precisar."
    : null;
}
