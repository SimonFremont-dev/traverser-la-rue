# Task 006 — SkillSyncService orchestrator

sequential: after 001, 002, 003, 004, 005 (needs all providers + models)

- `internal/sync/service.go`: SkillSyncService
  - Constructor takes SkillSQLRepository + SkillSyncConfig + list of Providers
  - `SyncAll(ctx) ([]SyncResult, error)`: iterate providers, call Fetch, resolve source/type IDs, BulkInsertSkills, update source.last_synced_at + upstream_version
  - Skip provider if source already synced (last_synced_at within 24h) unless --force
  - Each provider syncs independently — one failure doesn't stop others
  - `SyncSource(ctx, name string)`: sync a single provider by name
- `internal/sync/service_test.go`: mock providers, test orchestration, idempotency skip, error isolation, result aggregation
- TDD: mock-based tests first
