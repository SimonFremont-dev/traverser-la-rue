# Verification — One Profile

## Backend

| Check | Command          | Result                 |
| ----- | ---------------- | ---------------------- |
| Build | `go build ./...` | PASS                   |
| Tests | `go test ./...`  | PASS — all packages ok |
| Vet   | `go vet ./...`   | PASS                   |

## Frontend

| Check      | Command            | Result                            |
| ---------- | ------------------ | --------------------------------- |
| Type check | `npx tsc --noEmit` | PASS                              |
| Tests      | `npm test`         | PASS — 39/39 tests across 6 files |
| Lint       | `npx eslint .`     | PASS                              |

## Acceptance criteria

- [x] SQLite `profiles` table has `family_name` and `phone` columns (via guarded ALTER TABLE migration)
- [x] `GET /api/profile` returns the single profile or 404
- [x] `POST /api/profile` creates the profile or 409 on conflict
- [x] `PUT /api/profile` updates the single profile or 404
- [x] Legacy `/api/profiles*` routes still work
- [x] Frontend auto-loads profile on startup via `GET /api/profile`
- [x] Frontend shows creation form only when no profile exists
- [x] No profile selector dropdown in the UI
- [x] Family name and phone fields present in UI
- [x] All existing tests pass (backend + frontend)
