# Task 002 — HTTP handlers + service for templates, picture, resume generation

sequential: after 001 (needs repository methods)
parallel: with 003 (disjoint files: internal/api + internal/service vs internal/resume)

- Handlers in internal/api/handlers.go:
  - `GET /api/templates`, `POST /api/templates` (multipart, .docx only, PK magic bytes, 10 MB cap), `DELETE /api/templates/{id}` -> 204
  - `POST /api/profile/picture` (multipart, MIME-sniffed image, 5 MB cap), `GET /api/profile/picture`
  - `POST /api/resume/generate` -> file download (Content-Disposition attachment)
  - `GET /api/resumes`, `GET /api/resumes/{id}/download`
- Service methods in internal/service/service.go: template CRUD, picture storage
  under data/pictures/, resume assembly + persistence, file paths under
  data/templates/ and output/ (sanitized filenames)
- TDD: handler tests first (handlers_test.go / handlers_integration_test.go)
