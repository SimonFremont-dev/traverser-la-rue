# Feature Spec — One Profile

Derived from `000-prompt.md`.

## Goal

The app manages a single user profile stored in SQLite. When profile data
already exists in the database, it is loaded automatically on startup — no
manual profile creation or selection is needed.

## Profile data model

| Field        | Type   | Required |
| ------------ | ------ | -------- |
| Name         | string | yes      |
| Family name  | string | yes      |
| Email        | string | yes      |
| Phone number | string | no       |

## User stories

- As a user, I want my profile to be loaded automatically when I open the app
  if it already exists in the database, so I can resume editing immediately
- As a user, I want to create my profile (name, family name, email, phone)
  the first time I use the app
- As a user, I want to edit my profile information at any time
- As a user, I want to match my profile against job offers
- As a user, I never want to see a profile selector or be able to create a
  second profile — there is only one

## Acceptance criteria

- [ ] The `profiles` table in SQLite has columns: `name`, `family_name`, `email`, `phone`
- [ ] `GET /api/profile` returns the single profile (or 404 if none exists)
- [ ] `POST /api/profile` creates the profile (only allowed when none exists; returns 409 if one already exists)
- [ ] `PUT /api/profile` updates the single profile
- [ ] `GET /api/profiles` is removed or returns at most one profile
- [ ] The frontend auto-loads the profile on startup via `GET /api/profile`
- [ ] The frontend shows a creation form only when no profile exists (404)
- [ ] The frontend has no profile selector dropdown
- [ ] Phone number field is present in the UI
- [ ] Family name field is present in the UI
- [ ] All existing tests pass
- [ ] New tests cover the single-profile endpoints

## Non-goals

- Multi-profile support (explicitly out of scope)
- Authentication / user accounts
- Profile deletion
