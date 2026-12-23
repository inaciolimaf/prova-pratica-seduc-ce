# 03 — Accounts: admin registers users, users sign in

Until now the app had no login and anyone with the link could spend the AI budget. From this spec on,
**only signed-in people use the app**, and only an admin creates accounts (the owner registers, for
example, his sister). There is no public sign-up.

Reference implementation of the same pattern on this machine: `../balcao` (`api/modules/auth`: accounts,
credentials, access with attempt limit; `migrations/`; `make admin`; the web login screen and session
handling). Copy and adapt; this spec wins where they differ. Everything from specs 01 and 02 still holds.

## Data (first database of the project)

- **Postgres 17** + SQLAlchemy 2 async + asyncpg + Alembic, as in the standard (unit of work: only the
  session dependency commits; statement/lock/idle timeouts on every connection; SQL only through the
  query builder). Local compose: a `db` service; `docker-compose-coolify.yml`: `db` with a named volume, no
  domain, the password from Coolify's generated variable `${SERVICE_PASSWORD_POSTGRES}` (Coolify creates and keeps it; nobody types it) used both by `db` and in the api's `DATABASE_URL`, api `depends_on` db healthy, migrate on start
  (`MIGRATE_ON_START=true` in production). Tests: a test database URL (`TEST_DATABASE_URL`), one transaction
  per test with rollback; skip with a reason when absent locally; CI runs a Postgres service on tmpfs.
- Table `users`: id, email (unique, lowercased), name, password_hash (argon2; cheap parameters in tests),
  role (`admin` | `user`), active (bool), must_change_password (bool), created_at, last_login_at.
- Table `sessions`: id (random token hash), user_id, created_at, expires_at (30 days, sliding on use),
  revoked_at. The browser holds only an opaque token in an `HttpOnly; Secure; SameSite=Lax` cookie.
  CSRF: state-changing requests require the custom header `X-Requested-With: ensaio` (checked server-side);
  the cookie is never readable by JS.
- Table `login_attempts` (or the balcão mechanism): 5 failures per email+IP in 15 minutes → 429 with
  `Retry-After`, pt-BR message.

## Rules

- **First admin**: `make admin EMAIL=... NAME=...` (CLI `api/cli.py create-admin`) asks for the password
  twice on the terminal (getpass), never as an argument. In production it runs inside the api container
  (documented in `docs/deploy-coolify.md`: Coolify → api → Terminal → `python -m api.cli create-admin`).
- **Admin** (`/admin/usuarios`, tab "Usuários" visible only to admins): list users (name, email, role,
  active, last login), create a user (name, email, initial password typed by the admin, role), reset a
  user's password (new initial password typed by the admin), deactivate/reactivate, change role. An admin
  cannot deactivate or demote himself. New users and reset users get `must_change_password = true`.
- **User**: `/entrar` (email + password); on success, if `must_change_password`, a forced `/trocar-senha`
  screen before anything else; otherwise the app. "Sair" in the header revokes the session on the server.
  `/conta` lets the user change the password (current + new twice). Password rules: at least 8 characters;
  pt-BR messages.
- Password change, reset, deactivation → every other session of that user is revoked.
- **Protection**: every `/api/*` route except `POST /api/auth/login` and `GET /health` requires a valid
  session (401 pt-BR). Admin routes require role admin (403). The static web app loads for anyone, but every
  screen except `/entrar` redirects to `/entrar` when `GET /api/auth/me` answers 401 (and back to the
  requested page after login).
- **Endpoints**: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` → `{id, name, email,
  role, mustChangePassword}`, `POST /api/auth/password` (current, new), `GET/POST /api/admin/users`,
  `PATCH /api/admin/users/{id}` (name, role, active), `POST /api/admin/users/{id}/password`.
- The candidate's rehearsal data stays in the browser as today (out of scope to move it to the server), but
  the localStorage key is namespaced per user id so two people on the same computer do not mix drafts.
  Old un-namespaced data is adopted by the first user who signs in on that browser.
- The AI cache stays shared (a generated study guide serves every user).

## Secrets and settings

`DATABASE_URL` (required in production; in Coolify built from `SERVICE_PASSWORD_POSTGRES`), `SESSION_COOKIE_SECURE`
(default true in production). No secret has a default in production. `.env.example` and
`docs/deploy-coolify.md` list them; the deploy doc gains the step "create the first admin".

## Guarantees

Unit + integration tests: login ok/wrong/inactive/rate limited, session expiry and sliding, logout revokes,
password change revokes other sessions, admin CRUD with role checks (user gets 403, anonymous 401), admin
cannot lock himself out, CSRF header required, every protected route answers 401 without a session (one
test iterates the OpenAPI routes and asserts it, with the explicit public list), CLI create-admin. Web:
screen tests for login, forced password change, account page, admin users page, route guard and redirect
back; e2e login flow (API mocked) + axe on the new screens + 390 px. Mutation on the auth rules.

## Deploy note

Coolify auto-deploys every push to `main` (GitHub App). The compose change must work on the first deploy with no
manual variable: the database password comes from `SERVICE_PASSWORD_POSTGRES`. After that deploy the owner creates
the first admin in the api container terminal (`python -m api.cli create-admin`), typing his own password.
