# Implementation: Docker Compose Setup

## What was built

### Production mode (`make docker-up`)

- `docker-compose.yml` — two services on a shared bridge network:
  - **app**: built from the existing multi-stage `Dockerfile` (Node builds frontend → Go builds backend → Alpine runtime). Serves UI + API on `:8080`. SQLite via bind mount `./data`, output via `./output`.
  - **postgres**: `postgres:16-alpine` with healthcheck (`pg_isready`), named volume `postgres_data`, exposed on `:5432`.
- Switched postgres image from `postgres:16` to `postgres:16-alpine` for a smaller footprint.

### Development mode (`make docker-dev`)

- `docker-compose.dev.yml` — override that adds:
  - **app-dev**: built from `Dockerfile.dev` (Go 1.26 + air). Source bind-mounted at `/app`, named volumes for Go build/mod cache. Live reload on `.go` file changes via `.air.toml`.
  - **web-dev**: built from `web/Dockerfile.dev` (Node 22). Vite dev server on `:5173` with HMR. Proxies `/api/*` to `http://app-dev:8080` (configured in `web/vite.config.ts` via `VITE_API_PROXY` env var).
  - Production `app` service hidden behind `production` profile so it doesn't conflict in dev.

### Supporting files

| File                 | Change                                           |
| -------------------- | ------------------------------------------------ |
| `Dockerfile.dev`     | New — Go + air image                             |
| `web/Dockerfile.dev` | New — Node + Vite image                          |
| `.air.toml`          | New — air rebuild config                         |
| `web/vite.config.ts` | Added `server.proxy` for `/api`                  |
| `.dockerignore`      | Added dev files to exclusion list                |
| `Makefile`           | Added `docker-dev` and `docker-dev-down` targets |

## Verification

```bash
$ docker compose config --quiet && echo VALID
VALID

$ docker compose -f docker-compose.yml -f docker-compose.dev.yml config --quiet && echo VALID
VALID

$ docker compose config --services
postgres
app

$ docker compose -f docker-compose.yml -f docker-compose.dev.yml config --services
postgres
app-dev
web-dev
```
