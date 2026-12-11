# Design — One Profile

## Data model changes

### SQLite `profiles` table

Add two columns to the existing table:

```sql
ALTER TABLE profiles ADD COLUMN family_name TEXT NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN phone TEXT;
```

Full schema after change:

| Column      | Type      | Constraints               |
| ----------- | --------- | ------------------------- |
| id          | INTEGER   | PRIMARY KEY AUTOINCREMENT |
| name        | TEXT      | NOT NULL                  |
| family_name | TEXT      | NOT NULL DEFAULT ''       |
| email       | TEXT      | UNIQUE NOT NULL           |
| phone       | TEXT      | nullable                  |
| created_at  | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |
| updated_at  | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

### Go model (`internal/models/models.go`)

```go
type Profile struct {
    ID         int    `json:"id"`
    Name       string `json:"name"`
    FamilyName string `json:"family_name"`
    Email      string `json:"email"`
    Phone      string `json:"phone,omitempty"`
    // ... existing fields
}
```

## API changes

### New endpoints (single-profile, no ID in path)

| Method | Endpoint       | Description               | Success            | Error                     |
| ------ | -------------- | ------------------------- | ------------------ | ------------------------- |
| GET    | `/api/profile` | Get the single profile    | 200 + profile JSON | 404 if none exists        |
| POST   | `/api/profile` | Create the single profile | 201 + profile JSON | 409 if one already exists |
| PUT    | `/api/profile` | Update the single profile | 200 + profile JSON | 404 if none exists        |

### Deprecated endpoints (kept for backward compat, return at most one)

| Method | Endpoint             | Behavior                                             |
| ------ | -------------------- | ---------------------------------------------------- |
| GET    | `/api/profiles`      | Returns array with 0 or 1 profile                    |
| POST   | `/api/profiles`      | Alias for POST /api/profile                          |
| GET    | `/api/profiles/{id}` | Returns the profile if id matches the single profile |
| PUT    | `/api/profiles/{id}` | Alias for PUT /api/profile                           |

### Request/response bodies

```json
// POST /api/profile, PUT /api/profile body:
{
  "name": "Simon",
  "family_name": "Fremont",
  "email": "simon@example.com",
  "phone": "+33612345678"
}
```

## Repository changes (`internal/repository/sqlite_repository.go`)

- `InitSchema()`: add `family_name` and `phone` columns via `ALTER TABLE ... ADD COLUMN` guarded by a column-existence check (SQLite doesn't support `ADD COLUMN IF NOT EXISTS`)
- `GetSingleProfile()`: `SELECT ... FROM profiles ORDER BY id LIMIT 1` — returns `sql.ErrNoRows` when empty
- `CreateProfile()`: check if a profile already exists; return error if so
- `UpdateProfile()`: update the single profile (first row)
- All existing methods that use `profile_id` continue to work — the single profile's ID is used internally

## Service changes (`internal/service/service.go`)

- `GetSingleProfile()`: delegates to repo, wraps `sql.ErrNoRows` as a sentinel `ErrNoProfile`
- `CreateSingleProfile()`: checks existence, creates if none
- `UpdateSingleProfile()`: gets single profile, applies updates, saves

## Handler changes (`internal/api/handlers.go`)

New handlers:

- `getSingleProfile` — GET /api/profile
- `createSingleProfile` — POST /api/profile (409 on conflict)
- `updateSingleProfile` — PUT /api/profile

## Frontend changes

### `web/src/types.ts`

```ts
interface Profile {
  id: number;
  name: string;
  family_name: string;
  email: string;
  phone?: string;
  // ...
}
```

### `web/src/api.ts`

```ts
getProfile: () => request<Profile>("/profile"),       // GET /api/profile
createProfile: (body) => request<Profile>("/profile", jsonInit(body)),  // POST
updateProfile: (body) => request<Profile>("/profile", jsonInit(body, "PUT")), // PUT
```

### `web/src/App.tsx`

- On mount: call `GET /api/profile` — if 200, load profile directly; if 404, show creation form
- Remove `profiles` state and profile selector dropdown
- Creation form: name, family_name, email, phone fields
- `onSave`: call `PUT /api/profile`

### `web/src/components/MainPanel.tsx`

- Remove `profiles` prop and profile selector `<select>`
- Add family_name and phone input fields

## Migration strategy

- On startup, `InitSchema()` runs `ALTER TABLE` guarded by `PRAGMA table_info(profiles)` check
- Existing databases get the new columns with default empty values
- The first row in `profiles` becomes the single profile
