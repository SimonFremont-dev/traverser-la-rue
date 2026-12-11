# Go conventions

Language rules for Go projects scaffolded from the Tools library. Unlike
skills (loaded on demand from `.vibe/skills/`), rules in `.rules/` are always-on
conventions for the project's language.

## Layout

- Layout follows the Standard Go Project Layout: `cmd/<app>/main.go` is a thin
  entry point calling `internal/...`; public reusable code goes in `pkg/`;
  never create a `src/` directory.

## Clean architecture mapping

- The dependency rule is enforced structurally: domain code must not import
  `api/`, storage drivers, or frameworks.
- Layers map to packages: domain/entities in `internal/domain/...`, use cases
  in `internal/app/...`, interface adapters in `api/`, `internal/storage/`,
  and other `internal/...` adapters; `cmd/<app>/main.go` is the composition
  root that wires the concrete implementations.
- Ports are interfaces owned by the use case and defined next to it (e.g.
  `type CarRepository interface { ... }`), implemented by adapters in
  `internal/storage/`.

## Tooling and pipeline

- Lint: `.golangci.yml` enables ALL linters with an error/warning/info severity
  map. `make lint` runs it; `make lint-report` prints the per-severity health
  summary (error = must fix, warning = should fix, info = opinionated).
- Format: `make fmt-check` (CI gate) / `make fmt` (golangci-lint fmt).
- Tests: `make test` (`go test ./...`); keep `internal/` packages unit-tested.
- Build/release: `make build` → `bin/<project>`; `make release` runs a
  goreleaser snapshot; real releases happen on `v*` tags via `release.yml`.
- Pipeline: see `PIPELINE.md` — the six CI gates must stay green to merge.
- Security: `make security` runs `govulncheck ./...`.
