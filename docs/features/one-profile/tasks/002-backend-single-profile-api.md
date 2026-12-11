# Task 002 — Backend: single-profile API endpoints

**Type:** sequential (depends on task 001)

## What to do

1. Add `GetSingleProfile()`, `CreateSingleProfile()`, `UpdateSingleProfile()` to `internal/repository/sqlite_repository.go`
2. Add corresponding service methods in `internal/service/service.go` with a sentinel `ErrNoProfile` error
3. Add handlers in `internal/api/handlers.go`:
   - `GET /api/profile` → 200 or 404
   - `POST /api/profile` → 201 or 409 (conflict)
   - `PUT /api/profile` → 200 or 404
4. Register routes in `SetupRoutes()`

## Tests

- Add handler tests in `internal/api/handlers_test.go` for the three new endpoints (happy path + 404/409)

## Files

- `internal/repository/sqlite_repository.go`
- `internal/service/service.go`
- `internal/api/handlers.go`
- `internal/api/handlers_test.go`
