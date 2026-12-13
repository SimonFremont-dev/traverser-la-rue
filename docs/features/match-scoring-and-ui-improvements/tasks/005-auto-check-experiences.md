# Task 005 — Auto-check experiences >=50% match (TDD)

**Type**: sequential (depends on tasks 001 and 004)

## What

When match results are computed, automatically set `include_in_export = true`
for any experience whose match score exceeds 50%.

## Implementation

- In `App.tsx`, add a `useEffect` that runs when `matchResult` changes:
  ```tsx
  useEffect(() => {
    if (!profile || !matchResult || keywords.length === 0) return;
    const activeKeywords = keywords.filter(
      (k) => !deactivatedKeywords.has(k.toLowerCase()),
    );
    for (const exp of profile.experience) {
      if (exp.include_in_export) continue; // already included
      const score = computeExperienceScore(
        exp.skills.map((s) => s.name),
        activeKeywords,
      );
      if (score > 75) {
        void api.updateExperience(profile.id, exp.id, {
          include_in_export: true,
        });
      }
    }
    // After updates, refresh profile
  }, [matchResult]);
  ```
- Guard against re-triggering: only call update for experiences not already included.
- After auto-checking, call `refresh()` to get updated state.

## Tests (in `App.test.tsx`)

- When matchResult has high match for an experience, updateExperience is called
  with include_in_export: true
- Experiences already included are not re-updated
- Experiences with score <= 50% are not auto-checked
- No API calls when no matchResult

## Files

- `web/src/App.tsx`
- `web/src/App.test.tsx`
