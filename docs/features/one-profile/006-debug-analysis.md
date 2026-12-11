# Debug Analysis — HTTP 500 on "Create Profile"

**Analyzed**: User report: "HTTP 500 error when clicking Create profile button"
**Timestamp**: 2026-12-06T23:38:00Z
**Scope**: feature: one-profile
**Trigger**: explicit

---

## Input Summary

User reported HTTP 500 when clicking the "Create Profile" button in the UI.
Reproduced against the existing `data/personal.db` (old schema, 1 existing row).

---

## Probability-Ranked Root Causes

### High Probability (>70%)

#### 1. NULL `phone` column scanned into Go `string` — Probability: 97%

- **Category**: runtime-error
- **Description**: The `phone` column was added via `ALTER TABLE profiles ADD COLUMN phone TEXT` (nullable). Existing rows have `phone = NULL`. All SELECT queries scanned `phone` directly into `profile.Phone string`, causing `sql: Scan error on column index 4, name "phone": converting NULL to string is unsupported`.
- **Evidence**:
  > `GET /api/profiles` → HTTP 500: `failed to scan profile: sql: Scan error on column index 4, name "phone": converting NULL to string is unsupported`
  >
  > `PRAGMA table_info(profiles)` showed `phone|TEXT|0||0` (nullable, no default) and the existing row had NULL phone.
- **Impact**: high — caused 500 on GET /api/profiles, GET /api/profiles/{id}, and 404 on GET /api/profile (error masked as "no profile"). With stale frontend, this made the creation form appear despite an existing profile, and the subsequent POST also failed with 500 (UNIQUE constraint on email).
- **Recommended Actions**:
  1. Use `COALESCE(phone, '')` in all SELECT statements — DONE
  2. Alternatively use `sql.NullString` in Scan — not needed with COALESCE

#### 2. Service `GetSingleProfile` masked all repo errors as `ErrNoProfile` — Probability: 85%

- **Category**: runtime-error
- **Description**: `service.GetSingleProfile()` returned `ErrNoProfile` for ANY error from `repo.GetSingleProfile()`, including scan errors. This made the handler return 404 instead of 500, hiding the real error.
- **Evidence**: `GET /api/profile` returned 404 "No profile exists" even though a profile row existed.
- **Impact**: medium — hid the root cause during debugging.
- **Recommended Actions**: Check `errors.Is(err, repository.ErrProfileNotFound)` to distinguish "not found" from real errors — DONE. Exported `ErrProfileNotFound` from the repository package.

### Medium Probability (40-70%)

#### 3. Stale built frontend calling legacy endpoints — Probability: 60%

- **Category**: build-error
- **Description**: `web/static/assets/*.js` still contained the old `createProfile` (not `createSingleProfile`), calling `POST /api/profiles` instead of `POST /api/profile`. Combined with bug #1, the stale frontend showed the creation form and the legacy POST returned 500 on duplicate email.
- **Evidence**: `grep -o 'createSingleProfile\|createProfile' web/static/assets/*.js` → only `createProfile` found.
- **Impact**: medium — user-facing symptom was the 500 on "Create Profile".
- **Recommended Actions**: Rebuild frontend with `make web-build` after backend changes.

---

## Fixes Applied

| File                                       | Change                                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `internal/repository/sqlite_repository.go` | `COALESCE(phone, '')` in all 3 SELECT queries (GetProfile, GetAllProfiles, GetSingleProfile); exported `ErrProfileNotFound` |
| `internal/service/service.go`              | `GetSingleProfile` checks `errors.Is(err, repository.ErrProfileNotFound)` instead of mapping all errors to `ErrNoProfile`   |

## Verification (after fix)

| Endpoint                       | Before | After                          |
| ------------------------------ | ------ | ------------------------------ |
| `GET /api/profile`             | 404    | **200** with full profile JSON |
| `GET /api/profiles`            | 500    | **200** with profile array     |
| `GET /api/profiles/1`          | 500    | **200** with full profile JSON |
| `POST /api/profile` (existing) | 409    | **409** (unchanged, correct)   |
| `POST /api/profile` (fresh DB) | 201    | **201** (unchanged, correct)   |

All backend tests pass, all 39 frontend tests pass, 0 lint issues.

---

## Round 2 — "still doesn't work" after first fix

**Timestamp**: 2026-12-06T23:45:00Z

### Root cause: nil slices encoded as `null` crash the React frontend

#### 4. `POST /api/profile` returned `null` for array fields — Probability: 95%

- **Category**: runtime-error
- **Description**: Go encodes nil slices as `null` (not `[]`). The `Profile` struct fields `Skills`, `Experience`, `Education`, `Projects` lack `omitempty`, so the create response contained `"experiences":null,...`. The React frontend then accessed `profile.experiences.length` → `TypeError: Cannot read properties of null` → component crash → blank screen / error.
- **Evidence**: `createSingleProfile` handler encoded the raw `profile` from the request body (all slices nil). Frontend `MainPanel` does `section.items.length === 0` where `items = profile.experiences`.
- **Fixes applied**:
  1. `createSingleProfile` handler now calls `GetSingleProfile()` after create to return the full profile
  2. `repo.GetProfile` initializes all slices to empty arrays
  3. Frontend `normalizeProfile()` defaults null arrays to `[]` (defensive)
