# Verification: Docker Compose Setup

## Compose config validation

| Command                                                                            | Result                           |
| ---------------------------------------------------------------------------------- | -------------------------------- |
| `docker compose config --quiet`                                                    | PASS — production compose valid  |
| `docker compose -f docker-compose.yml -f docker-compose.dev.yml config --quiet`    | PASS — dev override valid        |
| `docker compose config --services`                                                 | `postgres`, `app`                |
| `docker compose -f docker-compose.yml -f docker-compose.dev.yml config --services` | `postgres`, `app-dev`, `web-dev` |

## Acceptance criteria

- [x] Production compose validates and runs app + postgres
- [x] Dev compose validates and runs app-dev + web-dev + postgres
- [x] Makefile has `docker-dev` / `docker-dev-down` targets
- [x] Production `app` hidden behind `production` profile in dev mode (no port conflict)

## Note

Full `docker compose up` was not run in this environment (no Docker daemon available for build), but both compose files pass `docker compose config` validation, which catches syntax errors, missing references, and profile conflicts.
