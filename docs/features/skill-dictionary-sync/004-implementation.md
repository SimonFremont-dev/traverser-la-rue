# Implementation — Skill Dictionary Sync

## What was built

### New package: `internal/sync/`

| File              | Purpose                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| `provider.go`     | `Provider` interface, `SkillEntry`, `SyncResult`                                   |
| `esco.go`         | ESCO REST API provider — paginated, multi-language, transversal skill mapping      |
| `rome.go`         | ROME 4.0 provider — Bearer auth, savoir-être → Soft Skill                          |
| `onet.go`         | O*NET v2.0 provider — email+key auth                                               |
| `service.go`      | `SkillSyncService` orchestrator — skip-if-recent, error isolation, metadata update |
| `repo_adapter.go` | Adapts `*SkillSQLRepository` to the `SkillRepo` interface                          |
| `factory.go`      | `BuildProviders(cfg)` — creates enabled providers from config                      |

### Database

- New migration `20261012_000001_skill_sync_metadata.sql`: `last_synced_at` + `upstream_version` on `source`, new types (Soft Skill, Transversal Skill, Competence)
- ROME added as official source in seed migration

### Config (`internal/config/config.go`)

- `SkillSyncConfig` struct with 8 fields, parsed from env vars in `LoadFromEnv()`
- Defaults: ESCO enabled (en,fr), ROME/O*NET disabled, sync on startup off

### Wiring

- `cmd/traverser-la-rue/main.go`: after migrations, if `SKILL_SYNC_ON_STARTUP=true`, runs `SyncAll`
- `cmd/skill-sync/main.go`: standalone CLI with `--source` and `--force` flags
- `make skill-sync` target

### Repository enhancements

- `UpdateSourceSyncMetadata`, `GetSourceSyncMetadata`, `ResolveTypeID`, `CountSkillsBySource`

## Test coverage

- 8 ESCO tests (pagination, multi-lang, errors, context cancel, type mapping)
- 5 ROME tests (auth, parsing, missing token, HTTP errors)
- 5 O*NET tests (credentials, parsing, HTTP errors)
- 5 service tests (sync all, skip, force, error isolation, single source)
- 2 config tests (defaults, env override)
- 2 migration tests (exists, idempotent)
- 3 provider interface tests

Total: 30 new tests, all passing.
