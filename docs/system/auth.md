# Accounts and sessions

Who may use the app. Since spec 03 only signed-in people reach the API: an **administrator** creates the accounts
(the owner registers, for example, his sister) and a **user** signs in with the e-mail and the password the
administrator gave. There is no public sign-up. The spec is `specs/03-accounts.md`; this file says what the code does.

## Where it is

| File | Role |
|---|---|
| `api/modules/auth/__init__.py` | The public interface of the module: the three routers, `require_session`, `create_user`, `User`, `Role` |
| `api/modules/auth/rules.py` | The pure rules: the numbers (attempt limit, session length, password minimum), the email shape, the CSRF check, the lock-out guard. No database, no clock: unit-tested and mutation-tested |
| `api/modules/auth/models.py` | Tables `users`, `sessions`, `login_attempts` (SQLAlchemy models on `api.core.db.Base`) |
| `api/modules/auth/credentials.py` | argon2id passwords (`HASHER`, off the event loop) and the random session tokens (`token_hash`: SHA-256) |
| `api/modules/auth/sessions.py` | Server-side sessions: `open_session`, `user_of` (the live session, slid when due), `revoke`, `revoke_all`, the cookie |
| `api/modules/auth/attempts.py` | The failed sign-ins in the database: `check` (429 with `Retry-After`), `record_failure`, `reset`, the advisory lock |
| `api/modules/auth/accounts.py` | Users: `create_user`, `by_email`, `by_id`, `list_users`, `update_user`, `set_password`, `change_password`, and the product errors |
| `api/modules/auth/login.py` | `sign_in`: the one place where an email and a password become a user |
| `api/modules/auth/deps.py` | Who is calling: `signed_in_user` (401, CSRF 403), `require_session` (forced password change), `require_admin` (403), `csrf_guard` |
| `api/modules/auth/schemas.py` | The wire shapes (camelCase), `PasswordText`, `PersonName` |
| `api/modules/auth/routes.py` | `public_router` (sign-in), `account_router` (sign-out, me, password), `user_dto` |
| `api/modules/auth/admin_routes.py` | `router`: the users' routes of the administrator |
| `api/core/main.py` | Mounts the routers; applies `require_session` to every protected router (`PROTECTED_ROUTERS`) |
| `api/core/db.py` | Engine, session factory, `DbSession` (the unit of work), `transaction`, `CONNECTION_LIMITS` |
| `api/core/clock.py` | `now()`: the one clock of the application (tests move it) |
| `api/cli.py` | `python -m api.cli create-admin --email ... --name ...` (the first administrator) |
| `migrations/env.py`, `migrations/versions/0001_accounts.py`, `alembic.ini` | Alembic: the environment and the first migration (the three tables) |
| `docker/entrypoint-api.sh` | Runs `alembic upgrade head` before the server when `MIGRATE_ON_START=true` |

## Data

Migration `0001_accounts` (`migrations/versions/0001_accounts.py`) creates the three tables. Postgres 17 through
SQLAlchemy 2 async and asyncpg; the schema is checked against the models by `tests/integration/test_migrations.py`.

| Table | Columns (meaning) |
|---|---|
| `users` | `id`, `email` (unique, lowercase), `name`, `password_hash` (argon2id), `role` (`admin` \| `user`, a checked varchar), `active`, `must_change_password`, `created_at`, `last_login_at` |
| `sessions` | `id_hash` (primary key: SHA-256 of the cookie token), `user_id` (cascade), `created_at`, `last_seen_at`, `expires_at` |
| `login_attempts` | `id`, `email` (normalized), `ip`, `occurred_at` (a failed sign-in) |

The cookie holds the random token; the table holds only its SHA-256, so a copy of the database cannot be replayed as
a cookie. Expired session rows are deleted on each new sign-in; failed attempts older than the window are deleted on
each new failure.

## Routes

| Method and path | Who | What it does | Errors (problem+json `type`) |
|---|---|---|---|
| `POST /api/auth/login` | anyone (CSRF header) | Signs in: `{email, password}`; sets the session cookie; answers `UserDto` | 401 `auth/login`; 429 `auth/too-many-attempts` (`Retry-After`) |
| `POST /api/auth/logout` | signed in | Ends this device's session on the server; clears the cookie; 204 | 401 `auth/session`; 403 `auth/csrf` |
| `GET /api/auth/me` | signed in (even when the password must change) | The signed-in user: `{id, name, email, role, mustChangePassword}` | 401 `auth/session` |
| `POST /api/auth/password` | signed in (even when the password must change) | `{currentPassword, newPassword}`: changes the password, ends the other sessions of the account; 204 | 400 `accounts/wrong-password`; 422 `accounts/short-password`; 401; 403 `auth/csrf` |
| `GET /api/admin/users` | admin | Every user: `{id, name, email, role, mustChangePassword, active, lastLoginAt}` | 401; 403 `auth/admin-only` |
| `POST /api/admin/users` | admin | Creates `{name, email, role, password}`; 201; `mustChangePassword` is true | 409 `accounts/email-taken`; 422 `accounts/invalid-email`, `accounts/short-password` |
| `PATCH /api/admin/users/{user_id}` | admin | Changes `name`, `role` and/or `active` (what is given); deactivating ends the user's sessions | 404 `accounts/not-found`; 409 `accounts/self-lockout` |
| `POST /api/admin/users/{user_id}/password` | admin | `{password}`: resets the password, `mustChangePassword` is true, the user's other sessions end; 204 | 404; 422 `accounts/short-password` |
| every other `/api/*` route (catalog, panel, study, coach) | signed in and not forced to change the password | the route itself | 401 `auth/session`; 403 `auth/must-change-password`; 403 `auth/csrf` |
| `GET /health` | anyone | Health check (unchanged) | none |

The interactive docs (`/api/docs`, `/api/openapi.json`) exist outside production only (`api/core/main.py`,
`dev_docs`). Production serves neither.

## How it works

- **Sign-in** (`login.sign_in`): the attempt limit is checked first (`attempts.check`, under the advisory lock
  `one_at_a_time` for the address); then the user is looked up by the normalized email. An unknown email, an inactive
  user and a wrong password give the same 401 and the same failure is recorded (`record_failure`). A correct password
  clears the pair's failures (`reset`) and sets `last_login_at`. The route **returns** the error response (it does
  not raise): the recorded failure must survive the request (`api.core.errors.error_response`).
- **Session** (`sessions.open_session`): a random token (32 bytes), its SHA-256 stored with `user_id` and
  `expires_at = now + 30 days`. The cookie is `ensaio_session`, `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in
  production (`Settings.secure_cookies`).
- **Each protected request** (`deps.signed_in_user` → `sessions.user_of`): finds the session by the token's hash
  and joins the active user; a session past `expires_at` is dead. Its expiry slides to `now + 30 days` when the last
  write is at least 10 minutes old, so a busy device is not written on each request.
- **CSRF**: every state-changing method (`POST`, `PATCH`, `PUT`, `DELETE`) needs the header `X-Requested-With: ensaio`
  (`rules.csrf_ok`). A cross-site form cannot set it. The web app sends it on every request. The check runs after the
  401 (an anonymous request answers 401, whatever the method).
- **Forced password change** (`deps.require_session`): a user with `must_change_password` gets 403
  `auth/must-change-password` on every protected route. Only `me`, `password` and `logout` answer (they use
  `signed_in_user`, not `require_session`).
- **Admin** (`deps.require_admin`): `require_session` plus `role == admin` (403 `auth/admin-only` otherwise).
- **Lock-out guard** (`accounts.update_user`, `rules.would_lock_out`): an admin cannot deactivate or demote himself
  (409 `accounts/self-lockout`). Every other admin change is allowed, so at least one active admin always remains.
- **Ends of sessions:** logout deletes the device's row; a password change (`routes.change_password`) and a reset
  (`admin_routes.reset_password`) delete the account's other sessions (`sessions.revoke_all` with the device that keeps
  its session); deactivation (`admin_routes.update_user`) deletes all of them.
- **Protection of the API** (`api/core/main.py`): `PUBLIC_ROUTERS` (health, sign-in) are mounted as they are;
  `PROTECTED_ROUTERS` (catalog, panel, study, coach) are mounted with `dependencies=[Depends(require_session)]`; the
  account and admin routers carry their own dependencies. A router that is not listed is public: the guarantee is
  `tests/integration/test_protection.py::test_every_other_route_answers_401_without_a_session`, which walks the
  OpenAPI operations.
- **First administrator** (`api/cli.py`): `create_admin` runs one transaction (`api.core.db.transaction`) and prints
  the e-mail. The password is asked twice with `getpass` (no echo, never an argument).

## Rules and guarantees

| Rule | Guaranteed by |
|---|---|
| Five failures for one email from one address in 15 minutes block the next sign-in (429 with `Retry-After`, pt-BR text) | `tests/unit/test_auth_rules.py::test_five_failures_block_until_the_oldest_leaves_the_window`, `tests/integration/test_auth_routes.py::test_five_failures_block_the_email_from_that_address_with_retry_after` |
| A blocked attempt does not extend the block; a correct password clears the failures | `tests/integration/test_auth_routes.py::test_a_blocked_attempt_does_not_extend_the_block`, `::test_a_correct_password_clears_the_failures` |
| The block lifts when the failures leave the window | `tests/integration/test_auth_routes.py::test_the_block_lifts_when_the_failures_leave_the_window` |
| Wrong password, unknown email and inactive user give the same answer | `tests/integration/test_auth_routes.py::test_a_wrong_password_and_an_unknown_email_get_the_same_answer`, `::test_an_inactive_user_cannot_sign_in` |
| A session lasts 30 days from its last use and slides on use | `tests/unit/test_auth_rules.py::test_a_session_lasts_thirty_days_from_the_moment_it_is_used`, `tests/integration/test_auth_routes.py::test_a_session_expires_thirty_days_after_its_last_use`, `::test_a_session_slides_on_use` |
| Logout ends the session on the server (a copied cookie fails) | `tests/integration/test_auth_routes.py::test_logout_ends_the_session_on_the_server` |
| A password change ends the other sessions and keeps this one | `tests/integration/test_auth_routes.py::test_a_password_change_ends_the_other_sessions_and_keeps_this_one` |
| The password change needs the current password; the new one has at least 8 characters | `tests/integration/test_auth_routes.py::test_a_password_change_needs_the_current_password_and_a_long_enough_new_one`, `tests/unit/test_auth_rules.py::test_a_password_needs_eight_characters_and_no_more` |
| CSRF header on state-changing requests, also on the sign-in | `tests/unit/test_auth_rules.py::test_state_changing_methods_need_the_header`, `tests/integration/test_auth_routes.py::test_a_state_changing_request_needs_the_csrf_header`, `::test_the_sign_in_also_needs_the_csrf_header` |
| A user who must change the password reaches only `me` and the change | `tests/integration/test_auth_routes.py::test_a_user_who_must_change_the_password_reaches_only_me_and_the_change` |
| Every `/api` route answers 401 without a session, except the sign-in and the health check | `tests/integration/test_protection.py::test_every_other_route_answers_401_without_a_session` |
| Admin routes: 401 anonymous, 403 user, CRUD for the admin | `tests/integration/test_admin_routes.py` (`test_only_an_admin_reaches_the_user_screen_api`, `test_the_admin_creates_a_user_who_must_change_the_initial_password`, `::test_a_deactivated_user_loses_the_session_and_cannot_sign_in`) |
| An admin cannot deactivate or demote himself | `tests/unit/test_auth_rules.py::test_an_admin_cannot_deactivate_or_demote_himself`, `tests/integration/test_admin_routes.py::test_the_admin_cannot_deactivate_or_demote_himself` |
| A password reset ends the other sessions and forces a new password | `tests/integration/test_admin_routes.py::test_a_password_reset_ends_the_other_sessions_and_forces_a_new_password` |
| The CLI asks the password twice and never takes it as an argument | `tests/integration/test_cli.py` (`test_create_admin_asks_the_password_twice_and_creates_the_account`, `test_create_admin_refuses_two_different_passwords`, `test_the_password_is_never_an_argument`) |
| Models and migrations agree | `tests/integration/test_migrations.py::test_the_models_have_no_change_the_migrations_do_not_make` |
| Production refuses the local database default and any missing key | `tests/unit/test_settings.py::test_production_refuses_the_local_database_default` (and the key tests) |
| Hashes are argon2id with the production parameters; tokens are stored as SHA-256 | `tests/unit/test_credentials.py` |

Mutation testing covers `api/modules/auth/rules.py` (in `[tool.mutation].paths`, tier "domain rules", 80%). The tests it
runs are the unit tests: the pure rules must not need the database.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | the local compose database (`postgresql+asyncpg://ensaio:ensaio@localhost:5438/ensaio`) | SQLAlchemy URL. Production refuses the default: Coolify builds it from `SERVICE_PASSWORD_POSTGRES` |
| `SESSION_COOKIE_SECURE` | unset: `true` in production, `false` elsewhere | The `Secure` attribute of the session cookie |
| `TEST_DATABASE_URL` | none | The test database (`tests/integration/conftest.py`). Without it, or when it does not answer, the database tests **skip** with a reason |

## Points of attention

- **Divergence from the spec, on purpose:** the session token is stored as a plain SHA-256 (`credentials.token_hash`),
  not an HMAC keyed by a secret: a random 32-byte token is not guessable, so a second secret would only add one more
  value to configure. The spec's "random token hash" is kept.
- **The forced password change is enforced by the API**, not only by the web screen: a user who must change it gets
  403 on every route but the three account routes.
- **The rate limit counts by email and address**, in the database, so it holds for every worker and every restart.
  A user behind a shared address can block a colleague with the same email; the email is the account's own, so that
  is rare and the window is 15 minutes.
- **Sessions of a deactivated user** end on the deactivation; a session of a deactivated user also fails in
  `sessions.user_of` (the join filters `active`), so nothing depends on the deletion alone.
- **The advisory lock** (`attempts.one_at_a_time`) serializes sign-ins from one address for the length of their
  transaction, so a burst cannot pass the check before the first failure is recorded.
- **Tests and concurrency:** one test connection cannot serve two overlapping requests, so the two concurrent
  generation tests use `make_client(..., overlapping=True)`, which replaces the protection with a no-op (they test the
  generation, not the sign-in). Every other test goes through the real protection.
- The migration's first revision is `0001` (not a timestamp): the project has one history, not a team's branches.
