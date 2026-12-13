# Task 003 — ESCO provider

sequential: after 002 (needs Provider interface)

- `internal/sync/esco.go`: ESCOProvider implementing Provider
  - HTTP client with 30s timeout, context-aware
  - Paginated fetch from ESCO REST API: `GET /ws/resource/concept?isInScheme=...skills&language={lang}&offset={n}&limit=100`
  - Parse JSON: prefLabel → Name, uri → ExternalID, definition → Description
  - Map concept type to TypeName: transversalSkill → "Transversal Skill", skill/knowledge → "Other"
  - Loop over configured languages (default en, fr)
  - Rate limit: 100ms between pages
- `internal/sync/esco_test.go`: httptest.Server with fixture JSON, test pagination, parsing, type mapping, error cases
- TDD: write tests first with mock HTTP responses, then implement
