# Commits — One Profile

## feat/one-profile

```
9ca55db feat: single-profile mode with family_name and phone
```

21 files changed, 746 insertions(+), 68 deletions(-)

### Files changed

**Backend:**

- `internal/models/models.go` — FamilyName + Phone fields on Profile
- `internal/repository/sqlite_repository.go` — schema migration, single-profile repo methods
- `internal/service/service.go` — ErrNoProfile, single-profile service methods
- `internal/api/handlers.go` — GET/POST/PUT /api/profile routes + handlers

**Frontend:**

- `web/src/types.ts` — family_name + phone on Profile, request types
- `web/src/api.ts` — getSingleProfile, createSingleProfile, updateSingleProfile
- `web/src/App.tsx` — auto-load on mount, no profile selector, new fields in creation form
- `web/src/components/MainPanel.tsx` — no profiles prop, family_name + phone inputs
- `web/vite.config.ts` — defensive import.meta.env access

**Tests:** `App.test.tsx`, `MainPanel.test.tsx`, `api.test.ts` updated

**Docs:** `000-prompt.md` through `005-verification.md` + 4 task files
