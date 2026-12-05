# Docker Setup for CV Builder

This document describes how to launch the entire CV Builder project using Docker Compose.

## Quick Start

```bash
# Launch the entire project (backend + frontend + PostgreSQL)
docker compose up -d --build
# or via Makefile:
make docker-up
```

Then open:

| Service    | URL                       |
| ---------- | ------------------------- |
| Frontend   | http://localhost:8080     |
| API        | http://localhost:8080/api |
| Health     | http://localhost:8080/api/health |
| PostgreSQL | localhost:5432            |

```bash
# Stop everything
docker compose down
# or:
make docker-down
```

## Development Mode (Frontend HMR)

To run the Vite dev server with hot module reload alongside the backend:

```bash
docker compose --profile dev up -d --build
# or:
make docker-dev
```

| Service            | URL                   |
| ------------------ | --------------------- |
| Frontend (Vite)    | http://localhost:5173 |
| Backend API        | http://localhost:8080 |

The Vite dev server proxies `/api/*` requests to the `app` container (`http://app:8080`) inside the Docker network.

## Architecture

### Containers

```
┌─────────────────────────────────────────┐
│  cv-builder-app (port 8080)             │
│  ├── Go backend (REST API)              │
│  ├── React SPA (served from web/dist)   │
│  └── SQLite (mounted: ./data)           │
│       │                                 │
│       ▼                                 │
│  cv-builder-postgres (port 5432)        │
│  └── PostgreSQL 16 (skills database)    │
│       migrations auto-applied on init   │
└─────────────────────────────────────────┘

  [dev profile only]
  cv-builder-frontend (port 5173)
  └── Vite dev server → proxies /api → app:8080
```

### Services

1. **app** (`cv-builder-app`) — The full application
   - Multi-stage Docker build: Go backend + React frontend compiled into one image
   - Go server serves the React SPA from `web/dist` and the REST API on port 8080
   - SQLite for personal data (profiles, resumes) — persisted via `./data` bind mount
   - Connects to PostgreSQL for shared skills data (ESCO, O*NET)

2. **postgres** (`cv-builder-postgres`) — PostgreSQL 16 Alpine
   - Stores standardized skills, sources, types
   - Migrations in `./migrations/` auto-applied on first init via `docker-entrypoint-initdb.d`
   - Persistent named volume `postgres_data`

3. **frontend** (`cv-builder-frontend`) — Dev-only (profile: `dev`)
   - Node 20 + Vite dev server on port 5173 with HMR
   - Proxies `/api` to `http://app:8080` (configurable via `VITE_PROXY_TARGET`)

### Networks

- **cv-builder-network**: Custom bridge network connecting all services

### Volumes

| Volume / Mount       | Purpose                                  |
| -------------------- | ---------------------------------------- |
| `./data:/app/data`   | SQLite database (persistent on host)     |
| `./output:/app/output` | Generated resumes (persistent on host) |
| `postgres_data`      | PostgreSQL data (Docker-managed)         |
| `./migrations:/docker-entrypoint-initdb.d:ro` | Auto-run SQL migrations on PG init |

## Environment Variables

All variables have sensible defaults — the project works with **zero configuration**.
Override by creating a `.env` file (`make env` scaffolds one from examples).

| Variable             | Default       | Description                          |
| -------------------- | ------------- | ------------------------------------ |
| `POSTGRES_DB`        | `traverser-la-rue` | PostgreSQL database name       |
| `POSTGRES_USER`      | `dev`         | PostgreSQL user                      |
| `POSTGRES_PASSWORD`  | `dev`         | PostgreSQL password                  |
| `SQL_DSN`            | auto-constructed from Postgres vars | PostgreSQL connection string for the app |
| `PORT`               | `8080`        | Backend HTTP port                    |
| `SQLITE_PATH`        | `/app/data/personal.db` | SQLite file path          |
| `VITE_PROXY_TARGET`  | `http://localhost:8080` (local) / `http://app:8080` (Docker dev) | Vite dev proxy target |

## Makefile Targets

| Target          | Command                                              |
| --------------- | ---------------------------------------------------- |
| `make docker-up`   | Launch entire project (app + postgres)            |
| `make docker-dev`  | Launch with frontend dev server (Vite HMR)        |
| `make docker-down` | Stop all containers                               |
| `make docker-logs` | Tail logs from all services                       |
| `make docker-build`| Build the Docker image manually                   |

## Testing the API

```bash
# Health check
curl http://localhost:8080/api/health

# Extract keywords
curl -X POST http://localhost:8080/api/extract-keywords \
  -H "Content-Type: application/json" \
  -d '{"text": "We need a Go developer with Docker and Kubernetes experience"}'

# List profiles
curl http://localhost:8080/api/profiles
```

## Dockerfile Details

The Dockerfile uses a **three-stage build**:

1. **go-build** (`golang:1.26-alpine`) — Compiles the Go backend with CGO enabled (required by `mattn/go-sqlite3`)
2. **frontend-build** (`node:20-alpine`) — Installs npm deps and builds the React app with Vite
3. **runtime** (`alpine:3.20`) — Minimal image with the Go binary + built frontend assets

## Troubleshooting

| Issue | Solution |
| ----- | -------- |
| Port 8080/5432 already in use | Change ports in `docker-compose.yml` |
| `docker compose up` fails on missing `.env` | Not needed — defaults are built in. Create `.env` only to customize |
| Frontend shows API errors in dev mode | Ensure `VITE_PROXY_TARGET=http://app:8080` is set (default in compose) |
| PostgreSQL not accepting connections | Wait for healthcheck: `docker compose ps` should show `healthy` |
| SQLite permission errors | Check `./data` directory permissions on host |

### Debug Commands

```bash
docker compose ps                          # List running containers
docker compose logs -f app                 # Backend logs
docker compose logs -f postgres            # Database logs
docker compose --profile dev logs -f frontend  # Vite dev logs
docker exec -it cv-builder-app sh          # Enter app container
docker exec -it cv-builder-postgres psql -U dev -d traverser-la-rue  # Query DB
```
