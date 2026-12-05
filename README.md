# traverser-la-rue

Génère automatiquement le contenu d'un CV à partir d'une offre d'emploi : entrez vos
expériences, compétences et une offre, l'API filtre vos informations pour ne garder que
le plus pertinent sur votre CV.

Generates tailored CV content from a job offer: enter your experience and skills plus a
job posting, and the API filters your profile to keep only what matters for that offer.

## Stack

- **Backend**: Go (`gorilla/mux`) — Standard Go Project Layout (`cmd/`, `internal/`)
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Zustand in `web/`, served as static files from `web/dist/`
- **Databases**: SQLite (personal data) + PostgreSQL (ESCO/O*NET skills dictionary)
- **Infra**: docker-compose (app + postgres), Atlas for migrations

## Project Structure

Follows the [Standard Go Project Layout](https://github.com/golang-standards/project-layout),
scaffolded from the [Tools](https://github.com/SimonFremont-dev/Tools) templates:

- `cmd/traverser-la-rue/` — application entry point (`main.go`)
- `internal/` — private application code (`api/`, `service/`, `repository/`, `models/`, `keyword/`, `config/`)
- `web/` — React frontend (Vite source in `web/src/`, build output in `web/dist/`)
- `migrations/` — SQL migrations (Atlas, one `atlas.<db>.hcl` per engine at the root)
- `examples/` — sample resume and job offers
- `scripts/` — helper scripts (`start.sh`, lint/branch checks)
- `docs/` — spec, API doc, user guide, runbook, ADRs, feature docs
- root: `go.mod`, `Makefile`, `Dockerfile`, `docker-compose.yml`, `.env.example`

Do not create a `src/` directory. See [docs/spec.md](docs/spec.md) for the full project spec.

## Quick Start

### With Docker (recommended)

```sh
make env          # create .env from .env*.example templates (gitignored)
make docker-up    # app + postgres via docker-compose
```

The app (backend + built frontend) is available at `http://localhost:8080`,
the API at `http://localhost:8080/api/...` (see [docs/api.md](docs/api.md)).

### Local Development

**Backend:**

```sh
make setup        # download Go + npm dependencies
make env          # create .env from the .env*.example templates
make run          # run the API on :8080 (PORT, SQLITE_PATH, SQL_DSN via .env)
```

**Frontend (hot reload):**

```sh
cd web
npm run dev       # Vite dev server on http://localhost:5173 (proxies /api to :8080)
```

Or with docker-compose (frontend only, backend still local):

```sh
docker compose --profile dev up -d frontend
```

### All Make Targets

```sh
make setup          # go mod download + cd web && npm ci
make run            # run the Go API locally
make test           # go test ./... + frontend tests
make test-coverage  # go test with coverage + frontend coverage
make lint           # golangci-lint + eslint
make fmt            # golangci-lint fmt + prettier --write
make fmt-check      # golangci-lint fmt --diff + prettier --check
make security       # govulncheck + npm audit
make build          # build Go binary + React frontend (web/dist/)
make web-build      # build React frontend only
make web-test       # run frontend tests (vitest)
make web-lint       # run frontend eslint
make web-type-check # run frontend tsc --noEmit
make web-fmt        # format frontend with prettier
make web-fmt-check  # check frontend formatting
make clean          # remove build artifacts
make docker-build   # build the Docker image
make docker-up      # start app + postgres
make docker-down    # stop containers
make env            # create .env from templates
```

## Frontend

See [web/README.md](web/README.md) for frontend-specific commands (dev server, build, test, lint).

## Documentation

- [docs/spec.md](docs/spec.md) — project spec (language, framework, databases, deployment)
- [docs/api.md](docs/api.md) — HTTP API endpoints
- [docs/user-guide.md](docs/user-guide.md) — end-user guide
- [docs/DOCKER_SETUP.md](docs/DOCKER_SETUP.md) — Docker setup
- [docs/database.md](docs/database.md) — database management (Atlas)
- [docs/features/react-frontend-verification.md](docs/features/react-frontend-verification.md) — frontend quality gates
- [PIPELINE.md](PIPELINE.md) — CI/CD merge gates
