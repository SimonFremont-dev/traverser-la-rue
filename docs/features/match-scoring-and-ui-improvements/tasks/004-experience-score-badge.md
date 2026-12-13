# Task 004 — Per-experience match score badge (TDD)

**Type**: sequential (depends on task 001; same file as 003)

## What

Show a match score badge on each experience card when an offer is loaded.

## Implementation

- In `MainPanel.tsx`, `ItemCard` receives a new optional prop `score?: number`
  (only passed for `kind === "experience"` when `matchResult` is present).
- Compute the score in the parent: for each experience item,
  `score = computeExperienceScore(item.skills.map(s => s.name), activeKeywords)`
  where `activeKeywords = keywords.filter(k => !deactivated.has(k.toLowerCase()))`.
  Wait — MainPanel doesn't have `keywords` or `deactivated`. Pass them as props
  from App.tsx, or compute scores in App.tsx and pass down.

  Better approach: compute scores in `App.tsx` after `runMatch`, store in a
  `Map<number, number>` (experienceId → score), pass to `MainPanel` as
  `experienceScores`.

- In `ItemCard`, when `kind === "experience" && score !== undefined`, render:
  `<span className={`score-badge${score > 75 ? " high" : score >= 50 ? " medium" : ""}`}>{score}% match</span>`

## Tests (in `MainPanel.test.tsx`)

- Score badge shown on experience cards when score provided
- Badge not shown on education/project cards
- Badge not shown when no score (no offer loaded)
- CSS class varies by score range

## Files

- `web/src/App.tsx` (compute and pass experienceScores)
- `web/src/components/MainPanel.tsx` (accept and render score badge)
- `web/src/components/MainPanel.test.tsx`
- `web/src/styles.css` (`.score-badge` styles)
