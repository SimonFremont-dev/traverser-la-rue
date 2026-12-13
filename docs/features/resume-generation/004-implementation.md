# Implementation — Resume Generation

Implemented per `tasks/001`–`006` with TDD (tests written first, then code).

## Backend (Go)

- `internal/models/models.go` — added `Template`; `Profile.picture_path`,
  `Resume.file_path`; `ResumeGenerationRequest.template_id`/`format`.
- `internal/repository/sqlite_repository.go` — `templates` table,
  `picture_path`/`filename`/`file_path` column migrations, template CRUD,
  picture get/set, `ListResumes`/`GetResume`, `UpdateTemplateFile`.
- `internal/resume/resume.go` (new, stdlib only) — `RenderDocx` (zip +
  WordprocessingML placeholder replacement; matched skills bold + first;
  `{{picture}}` embedded as inline image) and `RenderHTML` fallback;
  `CountTags`.
- `internal/service/service.go` — `NewServiceWithStorage` (data/output dirs),
  template/picture storage, `GenerateResumeDocument` (data assembly, render,
  persist) split into `renderDocument`/`renderDocx`/`renderHTMLDoc`/
  `attachProfilePicture`.
- `internal/api/handlers.go` — `GET/POST /api/templates`, `DELETE
  /api/templates/{id}`, `GET/POST /api/profile/picture`, `GET /api/resumes`,
  `GET /api/resumes/{id}/download`; `POST /api/resume/generate` now returns a
  file download when `template_id`/`format` is set (legacy text otherwise).
- `cmd/traverser-la-rue/main.go` — storage dirs wired from `SQLITE_PATH` dir
  + `output/`.

## Frontend (React)

- `web/src/types.ts`, `web/src/api.ts` — `Template`, `Resume`,
  `GenerateResumeRequest`, client methods for all new endpoints.
- `web/src/components/GenerateModal.tsx` — template picker + upload + format
  choice; replaces the Export button (now Generate) in `MainPanel`, plus a
  profile-picture upload control.
- `web/src/App.tsx` — modal state, generate/download flow, picture state.

## Tests

- Go: repository CRUD tests, renderer tests (fixture .docx built in-test),
  handler tests incl. multipart uploads and docx download.
- Web: `api.test.ts` (5 new), `GenerateModal.test.tsx` (4), Playwright
  `e2e/resume-generation.spec.ts` (2).
