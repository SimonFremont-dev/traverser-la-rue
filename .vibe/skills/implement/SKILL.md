---
name: implement
description: Implement the planned tasks with TDD and record what was built. Step 5 of the project flow / step 4 of the feature flow (orchestrated by the `orchestrate` skill). Reads the numbered task files from the plan step's `tasks/` folder.
input: docs/tasks/ (project) or docs/features/<feature>/tasks/ (feature) — or a single numbered task file
output: docs/005-implementation.md (project) or docs/features/<feature>/004-implementation.md (feature)
---

# Implement

Read the numbered task files in the input `tasks/` folder in numerical order
(`001-*.md`, `002-*.md`, ...) — or a single task file if one is given — and
implement the in-scope tasks following the `tdd` skill (red → green → refactor)
and the `clean-code` / `clean-architecture` practice skills.

Then write the implementation file (`docs/005-implementation.md` for project-level,
`docs/features/<feature>/004-implementation.md` for feature-level):

- tasks done vs. skipped (and why),
- files created/changed and what each is for,
- deviations from the task files / the design file (with an ADR in
  `docs/adr/` if the deviation is architectural),
- migrations added (`make db-new`), if any.

Do not mark a task done until its tests pass locally (`make test`).
