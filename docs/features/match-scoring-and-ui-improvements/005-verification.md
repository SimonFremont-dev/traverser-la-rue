# Verification — Match Scoring & UI Improvements

## Test results

```
 Test Files  6 passed (6)
      Tests  81 passed (81)
```

| File                                    | Tests | Status |
| --------------------------------------- | ----- | ------ |
| `src/api.test.ts`                       | 16    | PASS   |
| `src/matching.test.ts`                  | 13    | PASS   |
| `src/components/SkillPanel.test.tsx`    | 7     | PASS   |
| `src/components/JobOfferPanel.test.tsx` | 18    | PASS   |
| `src/App.test.tsx`                      | 5     | PASS   |
| `src/components/MainPanel.test.tsx`     | 22    | PASS   |

## Quality gates

| Gate                        | Result           |
| --------------------------- | ---------------- |
| TypeScript (`tsc --noEmit`) | PASS — no errors |
| ESLint (`eslint .`)         | PASS — no errors |
| Vitest (all tests)          | PASS — 81/81     |

## Acceptance criteria check

### Global match percentage

- [x] Percentage shown in Job Offer panel when offer loaded and matched
- [x] Computed as matched / total_active * 100
- [x] Updates reactively with deactivated keywords
- [x] Hidden when no offer loaded

### Unified Add section

- [x] Three forms replaced by one Add section with type selector
- [x] Dropdown: Experience / Education / Project
- [x] Correct form renders per selection, default is Experience
- [x] All existing add functionality preserved

### Per-experience score & auto-check

- [x] Score badge on each experience card when offer loaded
- [x] Score = matched keywords by experience / total active keywords * 100
- [x] Auto-check (include_in_export=true) when score > 50%
- [x] Auto-check via API, guarded against already-included items
- [x] Tests cover scoring and auto-check logic
