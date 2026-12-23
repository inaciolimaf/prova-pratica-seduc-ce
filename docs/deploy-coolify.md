# Deploy on Coolify

The owner deploys this by hand, from the Coolify panel. Nothing in the repository runs a deploy.
The production file is `docker-compose-coolify.yml`; its header lists what differs from the local
`docker-compose.yml`.

## What runs

| Service | Image | Port inside the network | Domain |
|---|---|---|---|
| `db` | `postgres:17-alpine` | 5432 (`expose`) | none |
| `api` | `docker/api.Dockerfile` (Python 3.12, uvicorn; migrates the database on start) | 8000 (`expose`) | none |
| `web` | `docker/web.Dockerfile` (Vite build served by Caddy) | 80 (`expose`) | **yes, the only one** |

Caddy in `web` serves the single-page app and proxies `/api/*` and `/health` to `api:8000`, so the
browser only ever talks to one origin.

The database holds the accounts (users, sessions, failed sign-ins; see `docs/system/auth.md`). It has a named volume,
`db-data`, kept across deploys. There is no other data on the server.

## Prerequisites

1. An OpenRouter API key from <https://openrouter.ai>. It must be a real key: production refuses to
   start with a key shorter than 32 characters or with the placeholder from `.env.example`.
2. A domain or subdomain pointing to the Coolify server (for example `ensaio.example.com`).
3. The repository on GitHub, branch `main`, reachable by Coolify.

## Environment variables to configure on the server

Keep this list up to date. Coolify's **Environment Variables** tab is state outside the repository:
never rename or remove a variable that is already set there.

| Variable | Required | Value | Notes |
|---|---|---|---|
| `OPENROUTER_API_KEY` | yes | your OpenRouter key | No default. Without it the deploy fails. The only variable you type. |
| `LLM_MODEL` | no | `deepseek/deepseek-v4-flash` | Default already in the compose file. |
| `LLM_PROVIDER` | no | `deepinfra` | Default already in the compose file. Empty lets OpenRouter choose. |
| `TZ` | no | `America/Fortaleza` | Default already in the compose file. |
| `SERVICE_PASSWORD_POSTGRES` | set by Coolify | a generated password | Coolify creates it on the first deploy because `db` and `api` use it (magic variable). Do not type it. |
| `SERVICE_USER_POSTGRES` | set by Coolify | a generated user | The database user, same rule. Do not type it. |
| `SERVICE_FQDN_WEB_80` | set by Coolify | the domain | Filled in when you assign the domain to `web` (step 5). Do not type it. |

Fixed by the compose file, do not set them: `ENVIRONMENT=production`, `DATABASE_URL` (built from the generated
password), `MIGRATE_ON_START=true`, `DATA_PATH` (baked into the image at `/app/data/themes-and-syllabus.json`).

## Steps

1. **Generate nothing by hand.** The only secret you type is the OpenRouter key. The database password is generated
   by Coolify.
2. In Coolify, create a new resource of type **Docker Compose** in your project (the menu names may
   differ slightly between Coolify versions).
3. Choose the GitHub repository and branch `main`. Set **Compose file** to
   `/docker-compose-coolify.yml`.
4. **Environment Variables**: add `OPENROUTER_API_KEY` (required) and, only if you want values other
   than the defaults, `LLM_MODEL` and `LLM_PROVIDER`. Check the table above.
5. **Domains**: assign the domain **only to the `web` service**, with `https://`. Do not assign a
   domain to `api` or `db`. Coolify writes `SERVICE_FQDN_WEB_80` from it.
6. Click **Deploy**. The first build takes a few minutes: the Python and Node images are built
   from scratch. `db` is healthy first, then `api` (it runs `alembic upgrade head` before the server starts;
   its start period is up to about 40 s), then `web`.
7. **Create the first administrator** (once, after the first successful deploy). The administrator is the owner: he
   types his own password, and nobody else sees it.
   - In Coolify, open the service `api` → **Terminal** (or the container's shell).
   - Run `python -m api.cli create-admin --email <your e-mail> --name "<your name>"`.
   - The command asks the password twice. Type it; the terminal does not show it.
   - It prints `administrador <e-mail> criado`. From then on, sign in at `https://<domain>/entrar`.
   - The administrator creates the other accounts in `/admin/usuarios` (the users get a first password that they
     change at the first sign-in).
8. **Check**:
   - `https://<domain>/` loads the app and asks for the sign-in;
   - `https://<domain>/health` answers with the API status;
   - In the panel, every service shows as healthy.
   - The interactive API docs (`/api/docs`) are **not served in production**: that is on purpose.
9. **Operate**:
   - Logs: Coolify's **Logs** tab of each service (JSON logs from the api in production).
   - Update: push to `main`, then deploy again by hand from the panel. A new migration runs on the start of the new
     `api` container.
   - Rollback: redeploy the previous commit from the panel. A migration already applied is not undone by a rollback:
     write the next migration instead.
   - Backup: the `db-data` volume holds the accounts. Back it up (Coolify's backup of the database service, or a dump
     of the `ensaio` database with `pg_dump`). The generated study material (`api-cache`) can be regenerated.

## Troubleshooting

- **Deploy fails at `api` with a message about `OPENROUTER_API_KEY`**: the variable is missing or
  shorter than 32 characters. Set it in the Environment Variables tab and deploy again.
- **`api` never becomes healthy**: read its logs. A `ValueError` at start is a settings problem
  (see above); an error from `alembic` is a migration problem (the logs name the revision); any other error is a bug
  to report.
- **`api` cannot reach the database**: `db` must be healthy first. Read the logs of `db`; the password and user come
  from the generated variables, do not replace them by hand.
- **`web` shows a blank page or the API calls fail**: check that the domain is on `web` only and
  that `api` is healthy; `/health` on the domain must answer.
- **Signing in answers "Muitas tentativas de entrar"**: five wrong passwords for one e-mail from one address block it
  for 15 minutes (`docs/system/auth.md`). Wait, or sign in from another address.
