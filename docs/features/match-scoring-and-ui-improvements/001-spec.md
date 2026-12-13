# Feature Spec — Match Scoring & UI Improvements

## Goal

Three related improvements to the job-offer matching experience:

1. **Global match percentage** — When a job offer is loaded and keywords are
   matched against the user's profile, show a percentage (e.g. "80% match:
   8 of 10 skills found").
2. **Unified "Add" section** — Merge the three separate add forms (Add
   Experience, Add Education, Add Project) into a single "Add" section where
   the user first selects the type (Experience / Education / Project) from a
   dropdown, then fills the relevant form.
3. **Per-experience match score & auto-select** — Each experience card shows
   its own match score against the loaded offer. If an experience's score is
   at or above 50%, its "include in export" checkbox is automatically checked.

## User Stories

### US1 — Global match percentage

- As a user, after loading a job offer, I see a match percentage displayed
  prominently in the Job Offer panel (e.g. "80% — 8/10 skills matched").
- As a user, the percentage updates when I deactivate/reactivate keywords.

### US2 — Unified Add section

- As a user, instead of three separate add forms at the bottom of the main
  panel, I see one "Add" section with a type selector (Experience / Education
  / Project).
- As a user, selecting a type shows the corresponding form fields.
- As a user, the default selected type is "Experience".

### US3 — Per-experience score & auto-select

- As a user, each experience card in the main panel displays a match score
  (percentage of offer keywords matched by that experience's skills).
- As a user, when an experience's match score is > 50%, its export checkbox
  is automatically checked (include_in_export = true) — this happens on the
  frontend after matching, and persists via the existing update API.
- As a user, the auto-check only applies to experiences (not education or
  projects), as specified.

## Acceptance Criteria

### Global match percentage

- [ ] When keywords are loaded and matched, a percentage is shown in the
      Job Offer panel header area (e.g. "Match: 80% (8/10)")
- [ ] The percentage is computed as matched / total_active_keywords * 100
- [ ] Updates reactively when keywords are deactivated/reactivated
- [ ] Hidden when no offer is loaded

### Unified Add section

- [ ] The three separate add forms are replaced by one "Add" section
- [ ] A dropdown/select lets the user choose Experience, Education, or Project
- [ ] The correct form fields render based on the selected type
- [ ] Default type is Experience
- [ ] All existing add functionality is preserved

### Per-experience score & auto-check

- [ ] Each experience card shows a match percentage badge when an offer is
      loaded (e.g. "60% match")
- [ ] The score is computed per-experience: (offer keywords matched by that
      experience's skills) / (total active offer keywords) * 100
- [ ] When score > 50%, the experience's include_in_export is automatically
      set to true (via API call)
- [ ] Auto-check happens after matching completes, not on every render
- [ ] Tests cover the scoring function and the auto-check logic

## Non-goals

- No backend API changes needed (all data already available via existing
  match endpoint and profile data)
- No changes to education or project auto-check behavior
- No persistence of match scores in the database
