# Feature Spec: Docker Compose Setup

## Description

Set up Docker Compose so the entire project (Go backend + React frontend + PostgreSQL) can be run with a single command, in both production and development modes.

## User Stories

- As a developer, I want `docker compose up` to start the full stack (app + postgres) so I can access the UI at `http://localhost:8080`
- As a developer, I want a dev mode with hot-reload (`make docker-dev`) so frontend (Vite HMR on :5173) and backend (air on :8080) reload independently on code changes
- As a developer, I want `make docker-dev-down` to tear down the dev stack cleanly

## Acceptance Criteria

- [ ] `docker compose config` validates the production compose file
- [ ] `docker compose -f docker-compose.yml -f docker-compose.dev.yml config` validates the dev override
- [ ] Production compose runs `app` (Go serving built frontend) + `postgres` (16-alpine with healthcheck)
- [ ] Dev compose adds `app-dev` (air live reload) + `web-dev` (Vite HMR with /api proxy)
- [ ] Makefile has `docker-dev` and `docker-dev-down` targets

## Technical Requirements

- Production: multi-stage `Dockerfile` (Node build → Go build → Alpine runtime), unchanged
- Dev: `Dockerfile.dev` (Go + air), `web/Dockerfile.dev` (Node + Vite)
- Vite dev server proxies `/api/*` to the Go backend container
- Named volumes for Go build cache, Go mod cache, and node_modules
