/**
 * Shapes of the accounts API (specs/03-accounts.md), taken from the generated `types.ts` (the backend's OpenAPI).
 * Only the names are local; never write a field here by hand.
 */
import type { components } from "./types";

type Schemas = components["schemas"];

export type UserRole = Schemas["Role"];
/** `GET /api/auth/me` and `POST /api/auth/login`. */
export type Account = Schemas["UserDto"];
/** One row of `GET /api/admin/users`; `lastLoginAt` is `null` before the first sign-in. */
export type AdminUser = Schemas["AdminUserDto"];
export type LoginInput = Schemas["LoginBody"];
/** `POST /api/auth/password`. */
export type PasswordChangeInput = Schemas["PasswordChangeBody"];
export type CreateUserInput = Schemas["NewUserBody"];
export type UpdateUserInput = Schemas["UserPatchBody"];
export type ResetPasswordInput = Schemas["PasswordResetBody"];
