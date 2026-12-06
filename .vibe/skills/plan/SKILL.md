---
name: plan
description: Break the design into an ordered, testable task list. Step 4 of the project flow / step 3 of the feature flow (orchestrated by the `orchestrate` skill). Creates one numbered file per task in a `tasks/` subfolder.
input: docs/003-design.md (project) or docs/features/<feature>/002-design.md (feature)
output: docs/tasks/001-<task>.md, 002-<task>.md, ... (project) or docs/features/<feature>/tasks/001-<task>.md, 002-<task>.md, ... (feature)
---

# Plan

Read the input design file and create **one numbered file per task** in a `tasks/`
subfolder. Task numbers are zero-padded 3 digits (`001`, `002`, ...) and define the
execution order.

## Output structure

For **project-level** planning (input: `docs/003-design.md`):
- Create the `docs/tasks/` directory
- Write each task as `docs/tasks/001-<task-name>.md`, `docs/tasks/002-<task-name>.md`, etc.

For **feature-level** planning (input: `docs/features/<feature>/002-design.md`):
- Create the `docs/features/<feature>/tasks/` directory
- Write each task as `docs/features/<feature>/tasks/001-<task-name>.md`, etc.

## What goes in each task file

Each numbered task file (e.g. `docs/tasks/001-<task-name>.md`) contains:

- a one-line description,
- the files it is expected to touch,
- how it will be tested (the behavior to cover, per the `tdd` skill),
- dependencies on earlier tasks (by number),
- a concurrency marker: `parallel` (list the task numbers it may run alongside) or
  `sequential` — a task is `sequential` when it depends on another task's
  output or touches the same files as a concurrent task. The `orchestrate`
  skill runs `parallel` batches concurrently in a multiplexer (tmux by
  default),
- whether it is in scope for the current iteration vs. later.

Order tasks so each one leaves the project buildable and tests green
(small vertical slices first, infrastructure/wiring last).
