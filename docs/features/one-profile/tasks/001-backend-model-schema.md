# Task 001 — Backend: model + SQLite schema migration

**Type:** sequential (must run first — other tasks depend on the model)

## What to do

1. Add `FamilyName` and `Phone` fields to `models.Profile` in `internal/models/models.go`
2. Update `SQLiteRepository.InitSchema()` in `internal/repository/sqlite_repository.go` to add `family_name` and `phone` columns via guarded `ALTER TABLE` (check `PRAGMA table_info(profiles)` first)
3. Update `CreateProfile`, `GetProfile`, `UpdateProfile`, `GetAllProfiles` in the repository to read/write the new columns

## Tests

- Update `internal/repository/sqlite_repository_test.go` to verify the new columns are created, saved, and loaded

## Files

- `internal/models/models.go`
- `internal/repository/sqlite_repository.go`
- `internal/repository/sqlite_repository_test.go`
