# traverser-la-rue

Génère automatiquement le contenu d'un CV à partir d'une offre d'emploi : entrez vos
expériences, compétences et une offre, l'API filtre vos informations pour ne garder que
le plus pertinent sur votre CV.

Generates tailored CV content from a job offer: enter your experience and skills plus a
job posting, and the API filters your profile to keep only what matters for that offer.

## Stack

- **Backend**: Go (`gorilla/mux`) — Standard Go Project Layout (`cmd/`, `internal/`)
- **Frontend**: vanilla TypeScript in `web/`, served as static files at `/static/`
- **Databases**: SQLite (personal data) + PostgreSQL (ESCO/O*NET skills dictionary)
- **Infra**: docker-compose (app + postgres), Atlas for migrations

## Project Structure

Follows the [Standard Go Project Layout](https://github.com/golang-standards/project-layout),
scaffolded from the [Tools](https://github.com/SimonFremont-dev/Tools) templates:

- `cmd/traverser-la-rue/` — application entry point (`main.go`)
- `internal/` — private application code (`api/`, `service/`, `repository/`, `models/`, `keyword/`, `config/`)
- `web/` — frontend assets (TypeScript source + compiled static files in `web/static/`)
- `migrations/` — SQL migrations (Atlas, one `atlas.<db>.hcl` per engine at the root)
- `examples/` — sample resume and job offers
- `scripts/` — helper scripts (`start.sh`, `test-frontend.sh`, lint/branch checks)
- `docs/` — spec, API doc, user guide, runbook, ADRs
- root: `go.mod`, `Makefile`, `Dockerfile`, `docker-compose.yml`, `.env.example`

Do not create a `src/` directory. See [docs/spec.md](docs/spec.md) for the full project spec.

## Development

```sh
make setup        # download Go dependencies
make env          # create .env from the .env*.example templates (gitignored)
make run          # run the API locally (PORT, SQLITE_PATH, SQL_DSN via .env)
make web-build    # compile the TypeScript frontend into web/static/
make test         # go test ./...
make lint         # golangci-lint run ./...
make build        # build bin/traverser-la-rue
```

Or with Docker:

```sh
make docker-up    # app + postgres via docker-compose (see docs/DOCKER_SETUP.md)
```

The web UI is then available at `http://localhost:8080`, the API at `http://localhost:8080/api/...`
(see [docs/api.md](docs/api.md)).

## Documentation

- [docs/spec.md](docs/spec.md) — project spec (language, framework, databases, deployment)
- [docs/api.md](docs/api.md) — HTTP API endpoints
- [docs/user-guide.md](docs/user-guide.md) — end-user guide
- [docs/frontend-setup.md](docs/frontend-setup.md) — frontend setup
- [docs/DOCKER_SETUP.md](docs/DOCKER_SETUP.md) — Docker setup
- [docs/database.md](docs/database.md) — database management (Atlas)
- [PIPELINE.md](PIPELINE.md) — CI/CD merge gates
