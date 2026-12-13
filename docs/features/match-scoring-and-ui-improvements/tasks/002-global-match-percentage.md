# Task 002 — Global match percentage in JobOfferPanel (TDD)

**Type**: sequential (depends on task 001)

## What

Display a match percentage in the Job Offer panel when keywords are loaded
and matched.

## Implementation

- In `JobOfferPanel.tsx`, when `keywords.length > 0 && matchResult !== null`,
  compute `totalActive = keywords.filter(k => !deactivated.has(k.toLowerCase())).length`
  and `percentage = computeMatchPercentage(matchResult.matched, totalActive)`.
- Render: `<div className="match-percentage">Match: {percentage}% ({matchResult.matched.length}/{totalActive})</div>`
- Place it above the "Detected Skills" heading.

## Tests (in `JobOfferPanel.test.tsx`)

- Renders percentage when keywords + matchResult present
- Shows correct percentage (e.g., 2 matched of 4 = 50%)
- Hidden when no keywords
- Hidden when matchResult is null
- Updates when deactivated changes (reactive)

## Files

- `web/src/components/JobOfferPanel.tsx`
- `web/src/components/JobOfferPanel.test.tsx`
- `web/src/styles.css` (add `.match-percentage` style)
