import type { UserRole } from "../../api/accounts-types";

/** The product names of the two account types, as the screens show them. */
export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrador",
  user: "Usuário",
};

export const roleLabel = (role: UserRole): string => ROLE_LABEL[role];
