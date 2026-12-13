# Task 009 — CLI command cmd/skill-sync + Makefile target

sequential: after 006, 007, 008 (needs service + config + wiring pattern)

- `cmd/skill-sync/main.go`: standalone CLI
  - Flags: `--source=esco,rome` (optional, default all enabled), `--force` (re-sync regardless of last_synced_at)
  - Load config from env, connect to PostgreSQL via SQL_DSN
  - Run migrations first (same as main.go), then SyncAll or SyncSource
  - Print summary table: source | version | fetched | inserted | duration | status
  - Exit code 0 on success, 1 if any provider failed
- `Makefile.lang`: add `SKILL_SYNC_CMD = go run ./cmd/skill-sync`
- `Makefile`: add `skill-sync:` target calling `$(SKILL_SYNC_CMD)`
- TDD: test flag parsing, output formatting
