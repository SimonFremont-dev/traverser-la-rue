# Task 001 — Backend models and SQLite schema

parallel: with 002 (disjoint files: internal/models, internal/repository)

- Add `Project`, `SkillRef`, `ExportRequest`, `ExportResponse` to internal/models/models.go
- Add `skills[]` to ProfileExperience/ProfileEducation, `projects[]` to Profile
- Add `common_skills` to MatchResponse
- Create SQLite tables: `projects`, `entity_skills(entity_type, entity_id, skill_id, skill_source, skill_name)` + indexes
- CRUD methods in sqlite_repository.go for experiences, education, projects, custom_skills, entity skill links
- Nested GetProfile returning all related data
- TDD: repository tests first
