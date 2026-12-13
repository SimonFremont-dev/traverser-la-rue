# Task 002 — Sync package: Provider interface + SkillEntry

parallel: with 001 (disjoint: internal/sync vs migrations+models)

- Create `internal/sync/provider.go`:
  - `SkillEntry` struct: Name, ExternalID, Description, TypeName
  - `Provider` interface: Name() string, Version() string, Fetch(ctx) ([]SkillEntry, error)
  - `SyncResult` struct: Source, Version, Fetched, Inserted, Duration, Error
- TDD: define interface, write a mock provider in test, verify interface contract
