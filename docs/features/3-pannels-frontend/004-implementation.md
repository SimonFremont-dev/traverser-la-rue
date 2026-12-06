# Implementation — 3-Panels Frontend

Executed as two parallel workstreams (backend / frontend) per tasks 001-004.

## Backend (internal/)

- `internal/models/models.go` — added `Project`, `SkillRef`, `ExportRequest`/`ExportResponse`; `Profile` gained `projects[]`; `ProfileExperience`/`ProfileEducation` gained `skills[]`; `MatchResponse` gained `common_skills`
- `internal/repository/sqlite_repository.go` — new `projects` and `entity_skills` tables + indexes; CRUD for experiences/education/projects/custom-skills; `LinkSkillToEntity`/`UnlinkSkillFromEntity`/`GetEntitySkills`; nested `GetProfile`; cascade delete of skill links in a transaction; fixed latent CHECK-constraint bug on empty proficiency
- `internal/service/service.go` — `GetProfile`, entity CRUD passthroughs, `CreateCustomSkill`/`DeleteCustomSkill`, `SearchSkills`, `common_skills` computation in `MatchProfileToKeywords`, `ExportResume` (EXPERIENCE -> EDUCATION -> PROJECTS sections, honoring selections)
- `internal/api/handlers.go` — full nested `GET /api/profiles/{id}`; generic entity CRUD routes (POST 201 / PUT 200 / DELETE 204); skill link/unlink for all three entity types; `GET/POST /api/profiles/{id}/custom-skills`, `DELETE .../custom-skills/{skillId}`; `GET /api/skills/search?q=`; `POST /api/export`
- Tests: `internal/api/handlers_test.go`, `internal/repository/sqlite_repository_test.go`, `internal/service/service_test.go`

## Frontend (web/src/)

- `App.tsx` — reworked to CSS-grid 3-column layout; removed 4-step wizard
- `components/MainPanel.tsx` — profile name/email, profile switcher, clickable item cards with inline edit/delete, three add-forms, Save + Export buttons, include-in-export checkboxes, highlighted matched skill tags
- `components/SkillPanel.tsx` — searchable PostgreSQL skills, add-to-link, custom skill creation + link, linked skills with remove, close button
- `components/JobOfferPanel.tsx` — URL load, pasted-text load (extract keywords), Match button, matched/unmatched keyword tags
- `api.ts` — full contract implementation (profiles CRUD, entity CRUD, skill link/unlink, custom-skills, skills list/search, extract-keywords, fetch-url, match, export)
- `types.ts` — all shared types
- `styles.css` — `.app-layout` grid (300px | 1fr | 340px, responsive), panel/item-card/skill-tag styles
- Removed superseded `Step*.tsx` / `ProfileModal.tsx`
- Tests: `api.test.ts` (15), `App.test.tsx` (2), `MainPanel.test.tsx` (9), `SkillPanel.test.tsx` (5), `JobOfferPanel.test.tsx` (5)
