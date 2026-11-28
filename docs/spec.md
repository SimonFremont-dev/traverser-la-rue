# traverser-la-rue — project spec

Filled in by the `project-spec` skill (`.skills/project-spec`). To change the
setup, re-run the skill — it asks the questions and re-applies the stages.

- Name: traverser-la-rue
- Language: go
- Module / import path: github.com/SimonFremont-dev/traverser-la-rue
- Container image: ghcr.io/SimonFremont-dev/traverser-la-rue
- Framework / main libraries: Go standard library + `gorilla/mux` (HTTP routing),
  `mattn/go-sqlite3` and `lib/pq` (databases). Frontend: React 19 + Vite +
  TypeScript in `web/` (Tools `react` language standards), checked with
  typescript-eslint/react-hooks + prettier, built into `web/static/` and served
  as static files by the API
- Database(s): sqlite, postgres — one `atlas.<db>.hcl` per engine, history in `migrations/`;
  credentials in `.env.<db>.example` merged into gitignored `.env` via `make env`
- Other data stores & infrastructure: local PostgreSQL 16 in `docker-compose.yml`
  (service `postgres`, consumed by the `app` service via `SQL_DSN`)
- CI/CD: github-actions — 6 merge gates in `ci.yml` (pre-checks, format, lint,
  security, test, build — go via golangci-lint/govulncheck, web via eslint/prettier/
  npm audit), image publish to ghcr.io in `docker.yml`, staging deploy via
  docker-compose in `cd.yml`, goreleaser in `release.yml`; see `PIPELINE.md`
- Deployment target: docker-compose (no `deployments/` manifests yet — not in prod;
  add the `kubernetes` stage when a cluster target is needed)
- Stages applied from the Tools repo: bootstrap, dev, quality, build, cicd, ai, docs, database
- Skill set (`.skills/`): project-spec, tdd, clean-code, clean-architecture, sql-migrations, git-conventions, go
- Coverage alerts — tools used here with NO conventions in the Tools repo
  (researched good practices should be added as templates):
  ⚠ the React SPA is built into `web/static/` and served by the Go binary —
  no Tools convention for embedding a built frontend in a Go image yet; candidate
  for a `build/go` overlay (multi-stage Dockerfile with a node webbuild stage)
  ⚠ `atlas.sum` not committed yet (no Atlas binary run so far) — generate it with
  `atlas migrate hash` before the first `make db-apply` in CI
