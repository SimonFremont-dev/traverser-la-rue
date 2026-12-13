# Task 005 — O*NET provider

sequential: after 002 (needs Provider interface); parallel with 003, 004 (disjoint files)

- `internal/sync/onet.go`: ONETProvider implementing Provider
  - HTTP client, email+key query params auth
  - Fetch skills from O*NET Web Services v2.0
  - Map: Skills → "Other", Abilities → "Soft Skill"
- `internal/sync/onet_test.go`: httptest.Server with fixture, test query params, parsing
- TDD: tests first
