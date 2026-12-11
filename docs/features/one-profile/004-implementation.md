# Implementation — One Profile

## Backend

### `internal/models/models.go`

- Added `FamilyName string \`json:"family_name"\``and`Phone string \`json:"phone,omitempty"\``to`Profile`

### `internal/repository/sqlite_repository.go`

- `InitSchema()` now calls `migrateProfileColumns()` after the main schema — adds `family_name` (TEXT NOT NULL DEFAULT '') and `phone` (TEXT) via guarded `ALTER TABLE` using `PRAGMA table_info(profiles)`
- `CreateProfile`, `GetProfile`, `UpdateProfile`, `GetAllProfiles` updated to read/write the new columns
- New methods: `GetSingleProfile()` (returns nil when no rows), `HasProfile()`, `CreateSingleProfile()` (errors if exists), `UpdateSingleProfile()` (updates first row)

### `internal/service/service.go`

- Added `ErrNoProfile` sentinel error
- New methods: `GetSingleProfile()` (loads full profile with nested data), `CreateSingleProfile()`, `UpdateSingleProfile()`

### `internal/api/handlers.go`

- New routes: `GET /api/profile`, `POST /api/profile`, `PUT /api/profile`
- `getSingleProfile` → 200 or 404; `createSingleProfile` → 201 or 409; `updateSingleProfile` → 200 or 404
- Legacy `/api/profiles*` routes kept for backward compatibility

## Frontend

### `web/src/types.ts`

- `Profile` gained `family_name: string` and `phone?: string`
- `CreateProfileRequest` and `UpdateProfileRequest` updated accordingly

### `web/src/api.ts`

- Added `getSingleProfile()`, `createSingleProfile()`, `updateSingleProfile()` targeting `/api/profile`

### `web/src/App.tsx`

- On mount: calls `GET /api/profile` — loads profile on 200, shows creation form on error (404)
- Removed `profiles` state and profile selector
- Creation form has name, family_name, email, phone fields
- `onSave` → `PUT /api/profile`

### `web/src/components/MainPanel.tsx`

- Removed `profiles` prop and `<select>` dropdown
- Added family_name and phone input fields

### `web/vite.config.ts`

- `server.proxy` for `/api` uses `import.meta.env?.VITE_API_PROXY` (defensive access)

## Tests

- Updated `api.test.ts`, `App.test.tsx`, `MainPanel.test.tsx` for new fields and removed props
- All 39 frontend tests pass, all backend tests pass, `go vet` and `eslint` clean
