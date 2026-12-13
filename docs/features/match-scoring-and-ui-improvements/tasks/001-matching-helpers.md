# Task 001 — Matching helper functions (TDD)

**Type**: sequential (foundation for all other tasks)

## What

Add pure helper functions to `web/src/matching.ts`:

1. `computeMatchPercentage(matched: string[], totalActive: number): number`
   - Returns `round(matched.length / totalActive * 100)` or `0` if totalActive is 0.

2. `computeExperienceScore(experienceSkills: string[], activeKeywords: string[]): number`
   - For each active keyword, check if any of the experience's skill names
     contains it or is contained by it (same matching logic as
     `matchKeywordsWithSkills`).
   - Returns `round(matchedCount / activeKeywords.length * 100)` or `0`.

## Tests (write first in `web/src/matching.test.ts`)

- `computeMatchPercentage([], 0)` → 0
- `computeMatchPercentage(["a","b"], 4)` → 50
- `computeMatchPercentage(["a","b","c","d"], 4)` → 100
- `computeExperienceScore([], ["react"])` → 0
- `computeExperienceScore(["React","TypeScript"], ["react","typescript","docker"])` → 67
- `computeExperienceScore(["React"], [])` → 0

## Files

- `web/src/matching.ts`
- `web/src/matching.test.ts`
