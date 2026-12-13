# Task 001 — Migration: sync metadata columns + soft-skill types

parallel: with 002 (disjoint: migrations/ vs internal/models)

- New migration `migrations/20261012_000001_skill_sync_metadata.sql`:
  - `ALTER TABLE source ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMP WITH TIME ZONE`
  - `ALTER TABLE source ADD COLUMN IF NOT EXISTS upstream_version VARCHAR(50)`
  - Insert new types: `Soft Skill`, `Transversal Skill`, `Competence` (ON CONFLICT DO NOTHING)
- Update `models.Source` struct: add `LastSyncedAt`, `UpstreamVersion` fields with json tags
- TDD: test that migration applies cleanly on a fresh test DB and is idempotent (run twice)
