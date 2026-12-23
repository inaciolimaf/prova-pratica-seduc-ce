/** The accounts calls (specs/03-accounts.md): the session, the person's own password, and the admin's users. */
import { requestJson } from "./client";
import type {
  AdminUser,
  Account,
  CreateUserInput,
  LoginInput,
  PasswordChangeInput,
  ResetPasswordInput,
  UpdateUserInput,
} from "./accounts-types";

export const accountKeys = {
  me: ["auth", "me"] as const,
  adminUsers: ["admin", "users"] as const,
};

export const fetchMe = () => requestJson<Account>("/api/auth/me");

export const login = (input: LoginInput) => requestJson<Account>("/api/auth/login", { body: input });

export const logout = () => requestJson<void>("/api/auth/logout", { method: "POST" });

export const changePassword = (input: PasswordChangeInput) =>
  requestJson<void>("/api/auth/password", { body: input });

export const fetchAdminUsers = () => requestJson<AdminUser[]>("/api/admin/users");

export const createUser = (input: CreateUserInput) =>
  requestJson<AdminUser>("/api/admin/users", { body: input });

export const updateUser = (id: number, input: UpdateUserInput) =>
  requestJson<AdminUser>(`/api/admin/users/${encodeURIComponent(id)}`, { method: "PATCH", body: input });

export const resetPassword = (id: number, input: ResetPasswordInput) =>
  requestJson<void>(`/api/admin/users/${encodeURIComponent(id)}/password`, { body: input });
