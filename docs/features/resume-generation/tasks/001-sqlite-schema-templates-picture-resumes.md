# Task 001 — SQLite schema, models and repository for resume generation

parallel: with 003 (disjoint files: internal/models + internal/repository vs internal/resume)

- Add `Template` model to internal/models/models.go:
  `{ id, name, format, file_path, tag_count, created_at }`
- Extend `Profile` with `picture_path`, extend `Resume` usage with `file_path`
- SQLite schema (InitSchema in sqlite_repository.go):
  - `templates(id, name, format, file_path, tag_count, created_at)`
  - `ALTER`-safe add of `profiles.picture_path TEXT`
  - `ALTER`-safe add of `resumes.file_path TEXT`
- Repository methods: CreateTemplate, ListTemplates, DeleteTemplate,
  SetProfilePicture/GetProfilePicture, SaveResumeFile/ListResumes/GetResumeFile
- TDD: repository tests first (sqlite_repository_test.go)
