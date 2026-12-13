# Task 004 — ROME 4.0 provider

sequential: after 002 (needs Provider interface); parallel with 003 (disjoint files)

- `internal/sync/rome.go`: ROMEProvider implementing Provider
  - HTTP client, Bearer token auth from config
  - Fetch from `https://api.francetravail.io/partenaire/rome4.0/v1/referentiel/competences`
  - Parse JSON, map savoir-être → "Soft Skill", savoir-faire → "Other"
- `internal/sync/rome_test.go`: httptest.Server with fixture, test auth header, parsing, type mapping
- TDD: tests first
