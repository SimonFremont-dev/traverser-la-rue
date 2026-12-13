# Implementation — Match Scoring & UI Improvements

## Summary

All three improvements implemented as frontend-only changes. 81 tests pass,
TypeScript compiles cleanly, ESLint passes.

## Changes by file

### `web/src/matching.ts`

- Added `computeMatchPercentage(matched, totalActive)` — global match %
- Added `computeExperienceScore(experienceSkills, activeKeywords)` — per-experience score

### `web/src/matching.test.ts`

- 10 new tests covering both helper functions (edge cases: empty inputs, rounding, bidirectional matching)

### `web/src/components/JobOfferPanel.tsx`

- Imported `computeMatchPercentage`
- Computes `totalActive` (non-deactivated keywords) and `matchPercentage`
- Renders `Match: {pct}% ({matched}/{totalActive})` above detected skills when offer loaded

### `web/src/components/JobOfferPanel.test.tsx`

- 5 new tests: percentage display, hidden when no keywords/matchResult, accounts for deactivated, 100% case

### `web/src/components/MainPanel.tsx`

- Added `experienceScores?: Map<number, number>` prop
- Added `ScoreBadge` component with color classes (high >=50%, medium 50-50%, default)
- `ItemCard` accepts `score?: number`, renders badge for experience kind only
- Replaced three always-visible add forms with unified `.add-section` containing a `<select>` dropdown (Experience/Education/Project) and conditional form rendering

### `web/src/components/MainPanel.test.tsx`

- 8 new tests: unified add section (default, switching types, submission), score badge (shown, hidden on non-experience, hidden without scores, CSS class)

### `web/src/App.tsx`

- Added `experienceScores` state (`Map<number, number>`)
- New `useEffect` on `matchResult`: computes per-experience scores via `computeExperienceScore`, stores in state, and auto-calls `api.updateExperience(..., { include_in_export: true })` for experiences with score > 50% that aren't already included
- Passes `experienceScores` to `MainPanel`

### `web/src/styles.css`

- `.match-percentage` — prominent blue display
- `.score-badge` / `.medium` / `.high` — color-coded badges
- `.add-section` — styled container for unified add section
