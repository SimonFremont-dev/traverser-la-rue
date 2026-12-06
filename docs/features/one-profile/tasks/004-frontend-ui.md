# Task 004 — Frontend: UI changes (auto-load, no selector, new fields)

**Type:** sequential (depends on task 003)

## What to do

1. In `web/src/App.tsx`:
   - On mount, call `GET /api/profile` — load directly on 200, show creation form on 404
   - Remove `profiles` state, profile selector, and `listProfiles` call
   - Creation form: add family_name and phone fields
   - `onSave` → `PUT /api/profile`
2. In `web/src/components/MainPanel.tsx`:
   - Remove `profiles` prop and the profile `<select>` dropdown
   - Add family_name and phone input fields next to name/email

## Tests

- Update `web/src/App.test.tsx` and `web/src/components/MainPanel.test.tsx`

## Files

- `web/src/App.tsx`
- `web/src/components/MainPanel.tsx`
- `web/src/App.test.tsx`
- `web/src/components/MainPanel.test.tsx`
