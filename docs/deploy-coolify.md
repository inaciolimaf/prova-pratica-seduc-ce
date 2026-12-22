# Deploy on Coolify

The owner deploys this by hand, from the Coolify panel. Nothing in the repository runs a deploy.
The production file is `docker-compose-coolify.yml`; its header lists what differs from the local
`docker-compose.yml`.

## What runs

| Service | Image | Port inside the network | Domain |
|---|---|---|---|
| `api` | `docker/api.Dockerfile` (Python 3.12, uvicorn) | 8000 (`expose`) | none |
| `web` | `docker/web.Dockerfile` (Vite build served by Caddy) | 80 (`expose`) | **yes, the only one** |

Caddy in `web` serves the single-page app and proxies `/api/*` and `/health` to `api:8000`, so the
browser only ever talks to one origin.

There is no database and no login. The only secret is the OpenRouter key.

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
| `OPENROUTER_API_KEY` | yes | your OpenRouter key | No default. Without it the deploy fails. |
| `LLM_MODEL` | no | `deepseek/deepseek-v4-flash` | Default already in the compose file. |
| `LLM_PROVIDER` | no | `deepinfra` | Default already in the compose file. Empty lets OpenRouter choose. |
| `TZ` | no | `America/Fortaleza` | Default already in the compose file. |
| `SERVICE_FQDN_WEB_80` | set by Coolify | the domain | Filled in when you assign the domain to `web` (step 5). Do not type it. |

Fixed by the compose file, do not set them: `ENVIRONMENT=production`, `DATA_PATH` (baked into the
image at `/app/data/themes-and-syllabus.json`).

## Steps

1. **Generate nothing.** The only secret is the OpenRouter key you already have.
2. In Coolify, create a new resource of type **Docker Compose** in your project (the menu names may
   differ slightly between Coolify versions).
3. Choose the GitHub repository and branch `main`. Set **Compose file** to
   `/docker-compose-coolify.yml`.
4. **Environment Variables**: add `OPENROUTER_API_KEY` (required) and, only if you want values other
   than the defaults, `LLM_MODEL` and `LLM_PROVIDER`. Check the table above.
5. **Domains**: assign the domain **only to the `web` service**, with `https://`. Do not assign a
   domain to `api`. Coolify writes `SERVICE_FQDN_WEB_80` from it.
6. Click **Deploy**. The first build takes a few minutes: the Python and Node images are built
   from scratch. `api` is healthy after its start period (up to about 40 s once started); `web`
   starts only after `api` is healthy.
7. **Check**:
   - `https://<domain>/` loads the app;
   - `https://<domain>/health` answers with the API status;
   - `https://<domain>/api/docs` shows the API documentation (optional).
   - In the panel, every service shows as healthy.
8. **Operate**:
   - Logs: Coolify's **Logs** tab of each service (JSON logs from the api in production).
   - Update: push to `main`, then deploy again by hand from the panel.
   - Rollback: redeploy the previous commit from the panel.
   - Backup: nothing to back up. The app keeps no data on the server.

## Troubleshooting

- **Deploy fails at `api` with a message about `OPENROUTER_API_KEY`**: the variable is missing or
  shorter than 32 characters. Set it in the Environment Variables tab and deploy again.
- **`api` never becomes healthy**: read its logs. A `ValueError` at start is a settings problem
  (see above); any other error is a bug to report.
- **`web` shows a blank page or the API calls fail**: check that the domain is on `web` only and
  that `api` is healthy; `/health` on the domain must answer.
