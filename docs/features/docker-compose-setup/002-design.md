# Design: Docker Compose Setup

## Architecture

### Production (`docker-compose.yml`)

```
┌─────────────────────────────────────┐
│  app (Alpine + Go binary)           │
│  - Serves API on :8080              │
│  - Serves built frontend from       │
│    web/static/ at / and /static/    │
│  - SQLite at /app/data (bind mount) │
│  - Connects to postgres via network │
└──────────┬──────────────────────────┘
           │ traverser-la-rue-network
┌──────────▼──────────────────────────┐
│  postgres:16-alpine                  │
│  - DB: traverser-la-rue              │
│  - Healthcheck: pg_isready           │
│  - Named volume: postgres_data       │
└─────────────────────────────────────┘
```

### Development (`docker-compose.dev.yml` override)

```
┌─────────────────┐     ┌──────────────────────────┐     ┌─────────────────┐
│  web-dev        │────▶│  app-dev (Go + air)      │────▶│  postgres       │
│  Vite :5173     │     │  :8080                   │     │  :5432          │
│  HMR + /api     │     │  Live reload on .go      │     │  16-alpine      │
│  proxy          │     │  changes                 │     │                 │
└─────────────────┘     └──────────────────────────┘     └─────────────────┘
```

## Files

| File                     | Purpose                                                                           |
| ------------------------ | --------------------------------------------------------------------------------- |
| `docker-compose.yml`     | Production: app + postgres                                                        |
| `docker-compose.dev.yml` | Dev override: app-dev + web-dev, hides production app behind `production` profile |
| `Dockerfile`             | Multi-stage prod build (unchanged)                                                |
| `Dockerfile.dev`         | Go + air for live reload                                                          |
| `web/Dockerfile.dev`     | Node + Vite dev server                                                            |
| `.air.toml`              | air config: rebuild on `.go` changes, exclude web/data/docs                       |
| `web/vite.config.ts`     | Added `server.proxy` for `/api` → backend                                         |
| `.dockerignore`          | Excludes dev files from prod build context                                        |
| `Makefile`               | `docker-dev` / `docker-dev-down` targets                                          |

## Volumes

| Volume             | Purpose                                         |
| ------------------ | ----------------------------------------------- |
| `postgres_data`    | Persistent PostgreSQL data                      |
| `./data` (bind)    | SQLite database file                            |
| `./output` (bind)  | Generated resumes                               |
| `go-build-cache`   | Go build cache (dev)                            |
| `go-mod-cache`     | Go module cache (dev)                           |
| `web-node-modules` | Isolates container node_modules from host (dev) |
