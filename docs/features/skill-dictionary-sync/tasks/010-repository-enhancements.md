# Task 010 — Repository enhancements for sync

sequential: after 001 (needs new columns); can run parallel with 006-009 (disjoint methods on same file, coordinate carefully)

- `internal/repository/sql_skill_repository.go`:
  - Add `UpdateSourceSyncMetadata(sourceName, version string) error` — sets last_synced_at=NOW(), upstream_version
  - Add `GetSourceSyncMetadata(sourceName string) (*models.Source, error)` — returns source with last_synced_at
  - Add `ResolveTypeID(typeName string) (int, error)` — helper to get type ID by name (used by sync service)
  - Add `CountSkillsBySource(sourceName string) (int, error)` — for verification/tests
- TDD: repository tests against test PostgreSQL
