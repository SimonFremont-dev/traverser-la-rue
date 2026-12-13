# Task 008 — Wire sync into main.go startup

sequential: after 006, 007 (needs service + config)

- `cmd/traverser-la-rue/main.go`: after `sqlRepo.RunMigrations("migrations")` succeeds and `cfg.SkillSync.OnStartup` is true:
  - Build providers from config (ESCO if enabled, ROME if enabled+token, O*NET if enabled+key)
  - Create SkillSyncService, call SyncAll with context.Background()
  - Log results per source; on error log warning but don't crash
- If sqlRepo is nil: log "skill sync skipped (no SQL database configured)"
- TDD: integration test with test PostgreSQL
