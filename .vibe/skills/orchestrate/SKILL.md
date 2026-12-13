---
name: orchestrate
description: Orchestrate a whole project or feature from specification to a ready PR by running each step skill in order. Includes automatic project setup and git workflow management. Supports both project-level and feature-level workflows. Help-debug skill runs automatically after verify if failures are detected.
input: user requirements (interactive) or existing spec files
output: docs/009-pr.md or docs/features/<feature>/008-pr.md
---

# Orchestrate a Project or Feature

Run the step skills in order for either **project setup** or **feature development**.
Each step reads its input file and writes its output markdown file; the output
of one step is the input of the next, creating a fully file-driven chain under `docs/`.

Every output file is **numbered with its step number** (zero-padded, 3 digits), so the
chain is visible in a plain file listing. The `plan` step is the only one whose output
is a folder: one numbered file per task in a `tasks/` subfolder.

### Project-level files (`docs/`)
```
docs/
├── 001-project-spec.md      # step 1: project-spec
├── 002-setup.md             # step 2: setup-project
├── 003-design.md            # step 3: design
├── tasks/                   # step 4: plan — one numbered file per task
│   ├── 001-<task>.md
│   ├── 002-<task>.md
│   └── ...
├── 005-implementation.md    # step 5: implement
├── 006-verification.md      # step 6: verify
├── 007-debug-analysis.md    # step 7: help-debug (auto if failures)
├── 008-commits.md           # step 8: commit
└── 009-pr.md                # step 9: pr
```

### Feature-level files (`docs/features/<feature>/`)
```
docs/features/<feature>/
├── 001-spec.md              # step 1: feature-spec
├── 002-design.md            # step 2: design
├── tasks/                   # step 3: plan — one numbered file per task
│   ├── 001-<task>.md
│   └── ...
├── 004-implementation.md    # step 4: implement
├── 005-verification.md      # step 5: verify
├── 006-debug-analysis.md    # step 6: help-debug (auto if failures)
├── 007-commits.md           # step 7: commit
└── 008-pr.md                # step 8: pr — updated + all PR checks confirmed
```

The **help-debug skill** automatically runs after verify if any failures are detected.

## 📋 Project-Level Workflow (New Projects)

For creating a new project from scratch:

| # | Step | Skill | Input | Output | Purpose |
|---|------|-------|-------|--------|---------|
| 1 | Global project spec | `project-spec` | user answers | `docs/001-project-spec.md` | Define global context + git settings |
| 2 | Project setup | `setup-project` | `docs/001-project-spec.md` | `docs/002-setup.md` | Scaffold project structure |
| 3 | Technical design | `design` | `docs/001-project-spec.md`, `docs/002-setup.md` | `docs/003-design.md` | Overall architecture |
| 4 | Task plan | `plan` | `docs/003-design.md` | `docs/tasks/001-*.md, 002-*.md, ...` | Numbered task files in a subfolder |
| 5 | Implementation (TDD) | `implement` | `docs/tasks/` | `docs/005-implementation.md` | Write code |
| 6 | Tests + quality gates | `verify` | `docs/005-implementation.md` | `docs/006-verification.md` | Validate everything |
| 7 | Debug analysis | `help-debug` | `docs/006-verification.md` | `docs/007-debug-analysis.md` | **AUTO: Root cause analysis if failures** |
| 8 | Conventional commit | `commit` | `docs/006-verification.md` + `docs/007-debug-analysis.md` | `docs/008-commits.md` | Commit to current branch |
| 9 | Pull request | `pr` | `docs/008-commits.md` | `docs/009-pr.md` | Create PR (if git enabled) |

**Git behavior**: If `Git Enabled = yes` in project-spec, `setup-project` initializes
git. All commits go to the current branch (usually main for project setup).

**Debug behavior**: Step 7 (help-debug) runs automatically if `docs/006-verification.md` contains
any failures (FAIL patterns). If verification passes, help-debug is skipped.

## 🎯 Feature-Level Workflow (Existing Projects with Git)

For adding features to an existing project (where `docs/001-project-spec.md` exists
and `Git Enabled = yes`):

| # | Step | Skill | Input | Output | Purpose |
|---|------|-------|-------|--------|---------|
| 1 | Feature spec | `feature-spec` | user answers, `docs/001-project-spec.md` | `docs/features/<feature>/001-spec.md` + **git branch + draft PR opened immediately** | Define feature + create branch + open PR |
| 2 | Technical design | `design` | `docs/001-project-spec.md`, `docs/features/<feature>/001-spec.md` | `docs/features/<feature>/002-design.md` | Feature architecture |
| 3 | Task plan | `plan` | `docs/features/<feature>/002-design.md` | `docs/features/<feature>/tasks/001-*.md, ...` | Numbered task files in a subfolder |
| 4 | Implementation (TDD) | `implement` | `docs/features/<feature>/tasks/` | `docs/features/<feature>/004-implementation.md` | Write feature code |
| 5 | Tests + quality gates | `verify` | `docs/features/<feature>/004-implementation.md` | `docs/features/<feature>/005-verification.md` | Validate feature |
| 6 | Debug analysis | `help-debug` | `docs/features/<feature>/005-verification.md` | `docs/features/<feature>/006-debug-analysis.md` | **AUTO: Root cause analysis if failures** |
| 7 | Conventional commit | `commit` | `docs/features/<feature>/005-verification.md` + help-debug output | `docs/features/<feature>/007-commits.md` | Commit to feature branch + push (PR stays current) |
| 8 | Pull request | `pr` | `docs/features/<feature>/007-commits.md` | `docs/features/<feature>/008-pr.md` | Update PR from feature branch to main + **confirm all PR checks passed** |

**Git behavior**: 
- Step 1 creates a new branch: `feat/<feature-name>` (or `fix/`, `refactor/`, etc.), pushes it, and **opens a draft PR to main immediately — before any work starts**
- Steps 2-7 work on this feature branch; step 7 (`commit`) pushes after each commit so the PR stays current
- Step 8 updates the existing PR and waits until **all PR checks pass** — the work is not finished until they do
- **All PRs must be reviewed and approved before merging**

**Debug behavior**: Step 6 (help-debug) runs automatically if `docs/features/<feature>/005-verification.md`
contains any failures. If verification passes, help-debug is skipped.

## ⚙️ Git Workflow Details

### Project Setup with Git

When `Git Enabled = yes` in `docs/001-project-spec.md`:

1. **`setup-project`** runs: `tools new ... --git`
2. Git repository is initialized
3. `core.hooksPath` is set to `githooks/` (if quality stage applied)
4. AI hooks are registered
5. Main branch (default: `main`) is ready for feature development

### Feature Development with Git

When starting a new feature with `Git Enabled = yes`:

1. **`feature-spec`** runs and:
   - Reads `docs/001-project-spec.md` to check git settings
   - Asks for feature name and type
   - **Creates new branch**: `feat/<feature-name>` (or `fix/`, `refactor/`, etc.)
   - **Switches to that branch**
   - Saves previous branch to `.vibe/feature-branches/<feature-name>.branch`
   - **Pushes the branch and opens a draft PR to main immediately** (`gh pr create --draft`), before any work starts — so CI runs on every push
   - Records the PR number in `.vibe/feature-branches/<feature-name>.pr`
   - Writes `docs/features/<feature-name>/001-spec.md`

2. **All subsequent steps** (design, plan, implement, verify, help-debug) work on this feature branch

3. **`commit`** runs and:
   - Commits changes to the **current branch** (feature branch)
   - **Pushes the branch** so the PR stays current and CI re-runs
   - Appends to `docs/features/<feature-name>/007-commits.md`

4. **`pr`** runs and:
   - Reads `docs/001-project-spec.md` for main branch name
   - **Updates the existing draft PR** from feature branch to main (`gh pr edit`), or creates it if missing
   - Marks it ready for review once local gates are green (`gh pr ready`)
   - **Waits until all PR checks pass** (`gh pr checks`) — the flow is not finished until they do
   - Writes PR info to `docs/features/<feature>/008-pr.md`
   - Provides PR URL to user

5. **After PR merge**:
   - User should return to previous branch: `git checkout <previous-branch>`
   - Optionally delete feature branch: `git branch -d <feature-branch>`

### Without Git

When `Git Enabled = no` in `docs/001-project-spec.md`:

- `setup-project` runs without `--git` flag
- `feature-spec` does NOT create branches
- All work happens on the current branch
- `commit` commits to the current branch
- `pr` skips PR creation (or provides manual instructions)

## 🔄 Rules (Both Workflows)

- Run steps strictly in order; do not start a step whose input file is
  missing or stale — finish (or re-run) the previous step first.
- Steps are always sequential; concurrency applies only *within* the
  `implement` step, across independent tasks (see below).
- If the user already has a spec file (project or feature), start from that
  step instead of step 1.
- **Project spec is always available**: `docs/001-project-spec.md` provides global
  context and git settings that all steps reference.
- Practice skills (`tdd`, `clean-code`, `clean-architecture`, `git-conventions`), 
  tool skills (`sql-migrations`), and the always-on `.rules/` / `.hooks/` are applied
  *within* the steps, not as separate pipeline stages.
- The **help-debug skill** runs automatically after verify if failures are detected, or can
  be explicitly invoked at any time.
- After each step, summarize for the user: what was written and where.
- If a step fails (e.g. gates not green in `verify`), fix and re-run that
  step and the following ones — never skip ahead.

## 🎪 Running independent tasks concurrently (multiplexer set)

`docs/tasks/` (or `docs/features/<feature>/tasks/`) holds one numbered file per
task (`001-<task>.md`, `002-<task>.md`, ...); each file marks the task as `parallel`
(with the tasks it may run alongside) or `sequential`. Run each batch of
parallel tasks concurrently in a terminal multiplexer session set —
**default: `tmux`** (set `MUX=zellij` or `MUX=screen` to switch).

- For each task in the batch, open a dedicated window in a session named
  after the project, e.g.:
  `tmux new-session -d -s <project> -n <task>` (first task) then
  `tmux new-window -t <project> -n <task>` for the others, and drive each
  with `tmux send-keys -t <project>:<task> '<agent command for the task>' Enter`.
- Wait for the whole batch: poll each window with
  `tmux capture-pane -t <project>:<task> -p` and read the result; a task is
  done when its agent reports completion or its output file exists.
- Collect and merge the batch results (code, implementation.md entries),
  resolve any conflict between tasks that touched the same area, then proceed
  to the next batch. Kill the session when done (`tmux kill-session -t <project>`)
  or reuse it for the next batch.
- Never run tasks concurrently when they touch the same files or when one
  task's output is another's input — those stay `sequential` in the plan.

## 📌 Quick Reference

### For a new project:
```
Use orchestrate -> project-spec -> setup-project -> design -> plan -> 
implement -> verify -> help-debug (auto if failures) -> commit -> pr
```
Creates `docs/001-project-spec.md` with git settings.
If git enabled, initializes git repository.
**Debug runs automatically if verify fails.**

### For a new feature (git enabled):
```
Use orchestrate -> feature-spec -> design -> plan -> implement -> verify -> 
help-debug (auto if failures) -> commit -> pr
```
- `feature-spec` creates branch `feat/<feature-name>` and **opens a draft PR to main immediately**
- All work happens on this branch; every commit is pushed so the PR stays current
- `pr` updates the PR and **confirms all PR checks passed** before the work is finished
- **PR must be reviewed before merging**
- **Debug runs automatically if verify fails.**

### For a new feature (git disabled):
```
Use orchestrate -> feature-spec -> design -> plan -> implement -> verify -> 
help-debug (auto if failures) -> commit
```
All work happens on current branch, no PR created.
**Debug runs automatically if verify fails.**

## 🔒 Key Files and Directories

### Global (one per project):
- `docs/001-project-spec.md` - Global project specification + git settings
- `docs/002-setup.md` - Project structure info
- `docs/003-design.md` - Overall project architecture
- `docs/tasks/001-*.md, 002-*.md, ...` - Initial project tasks (one file per task)
- `docs/005-implementation.md`
- `docs/006-verification.md`
- `docs/007-debug-analysis.md` - **Root cause analysis (auto-generated if failures)**
- `docs/008-commits.md` - All project commits
- `docs/009-pr.md` - Main project PRs

### Per Feature (`docs/features/<feature>/`):
- `001-spec.md` - Feature specification
- `002-design.md` - Feature architecture
- `tasks/001-*.md, ...` - Feature tasks (one file per task)
- `004-implementation.md`
- `005-verification.md`
- `006-debug-analysis.md` - **Root cause analysis (auto-generated if failures)**
- `007-commits.md` - Feature commits
- `008-pr.md` - Feature PR info

### Git Tracking:
- `.vibe/feature-branches/<feature>.branch` - Stores previous branch for each feature

## ⚠️ Important: Review Before Merge

When `Git Enabled = yes`:
- ✅ **All feature development happens in isolated branches**
- ✅ **Main branch always remains stable**
- ✅ **All changes can be reviewed before merging**
- ✅ **Git history remains clean and organized**
- ✅ **Multiple features can be developed in parallel**
- ✅ **All PRs must be reviewed and approved before merging**
- ✅ **The PR is opened as a draft before implementation starts, and all PR checks must pass before the work is finished**
- ✅ **Debug analysis is automatically generated when verification fails**
