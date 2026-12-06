# Task 002 — Backend service and API handlers

parallel: with 001 (disjoint files: internal/service, internal/api)

- Service: GetProfile, entity CRUD passthroughs, custom skill create/delete, SearchSkills, common_skills in MatchProfileToKeywords, ExportResume
- Handlers: entity CRUD routes, skill link/unlink routes, custom-skills routes, GET /api/skills/search, POST /api/export
- TDD: service tests then handler tests (httptest)
