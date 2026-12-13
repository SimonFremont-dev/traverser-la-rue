# Technical Design — Match Scoring & UI Improvements

## Architecture Overview

All three improvements are **frontend-only**. No backend API changes are
needed — the existing `/api/match` endpoint and profile data provide all
required information.

## Improvement 1: Global Match Percentage

### Data flow

```
JobOfferPanel receives: keywords[], deactivated:Set, matchResult
  -> compute: totalActive = keywords.filter(k => !deactivated.has(k.toLowerCase())).length
  -> matchedCount = matchResult.matched.length
  -> percentage = totalActive > 0 ? round(matchedCount / totalActive * 100) : 0
  -> render: "Match: {percentage}% ({matchedCount}/{totalActive})"
```

### Changes

- **JobOfferPanel.tsx**: Add a match percentage display above the detected
  skills list, shown only when `keywords.length > 0 && matchResult !== null`.
- **matching.ts**: Add a pure helper `computeMatchPercentage(matched: string[], totalActive: number): number`.
- **CSS**: Style the percentage prominently (large font, colored).

## Improvement 2: Unified Add Section

### Data flow

```
MainPanel "Add" section
  -> useState<EntityKind>("experience") for selected type
  -> <select> with options: experience, education, project
  -> conditionally render AddExperienceForm / AddEducationForm / AddProjectForm
```

### Changes

- **MainPanel.tsx**: Replace the `<div className="add-forms">` containing all
  three forms with a single section containing a `<select>` dropdown and the
  conditionally-rendered form. The three form components stay as-is but are
  rendered one at a time.

## Improvement 3: Per-Experience Score & Auto-Check

### Scoring logic

For each experience, compute what fraction of the active offer keywords are
covered by that experience's linked skills:

```
experienceScore(exp, activeKeywords, matchResult) =
  matchedSkills = exp.skills.filter(s => matchResult.matched.includes(s.name))
  return activeKeywords.length > 0
    ? round(matchedSkills.length / activeKeywords.length * 100)
    : 0
```

Wait — this is wrong. The score should be: of the offer keywords, how many
are matched by THIS experience's skills. Since matchResult.matched contains
keywords that matched ANY skill in the profile, we need to check which of
those matched keywords correspond to skills on this specific experience.

Corrected:

```
experienceScore(exp, activeKeywords, matchedKeywords) =
  expSkillNames = exp.skills.map(s => s.name.toLowerCase())
  matchedByExp = activeKeywords.filter(kw =>
    expSkillNames.some(sn => sn.includes(kw.toLowerCase()) || kw.toLowerCase().includes(sn))
  )
  return activeKeywords.length > 0
    ? round(matchedByExp.length / activeKeywords.length * 100)
    : 0
```

### Auto-check logic

After `runMatch` completes and `matchResult` is set, iterate over all
experiences. For each with score > 50% and `include_in_export === false`,
call `api.updateExperience(profile.id, exp.id, { include_in_export: true })`.

This must happen in a `useEffect` that watches `matchResult`, with a guard
to avoid infinite loops (only auto-check when score > 50% AND not already
included).

### Changes

- **matching.ts**: Add `computeExperienceScore(experience, activeKeywords): number`.
- **MainPanel.tsx**: `ItemCard` receives the computed score as a prop and
  displays it as a badge. Only for `kind === "experience"`.
- **App.tsx**: Add a `useEffect` on `matchResult` that auto-checks
  experiences with score > 50%.
- **CSS**: Style the score badge (green if > 50%, orange if 50-50%, grey otherwise).

## File Impact Summary

| File                                        | Change                                                 |
| ------------------------------------------- | ------------------------------------------------------ |
| `web/src/matching.ts`                       | Add `computeMatchPercentage`, `computeExperienceScore` |
| `web/src/matching.test.ts`                  | Tests for new helpers                                  |
| `web/src/components/JobOfferPanel.tsx`      | Show global match %                                    |
| `web/src/components/JobOfferPanel.test.tsx` | Test match % display                                   |
| `web/src/components/MainPanel.tsx`          | Unified Add section, per-exp score badge               |
| `web/src/components/MainPanel.test.tsx`     | Tests for unified add, score badge                     |
| `web/src/App.tsx`                           | Auto-check useEffect for >=50% experiences             |
| `web/src/App.test.tsx`                      | Test auto-check behavior                               |
| `web/src/styles.css`                        | Styles for %, badge, unified add                       |
