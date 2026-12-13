# AGENTS.md — agent instructions for cv-builder

This project was scaffolded from the Tools library
(https://github.com/SimonFremont-dev/Tools). Keep it that way.

## Conventions

- Language: go. Layout, lint config, Makefile targets and pipeline come
  from the Tools templates — do not invent parallel conventions.
- All commands go through the Makefile: `make setup run test lint fmt-check
security build docker-build k8s-deploy lint-report` (see `make help`-style
  targets in the Makefile; per-language commands in `Makefile.lang`).
- CI/CD: see `PIPELINE.md`. The merge gates are the jobs of
  `.github/workflows/ci.yml`; never weaken them.
- Templates and placeholder rules: `docs/conventions.md` in the Tools repo.

## Changing the project setup with an agent

- Hooks live in `.vibe/hooks/` — AI agent hooks (`hooks.toml`): `notify.sh` plays a
  ding from `.vibe/hooks/sounds/` (e.g. `totaly_spies.wav`) on Notification/Stop, i.e. when
  the agent is waiting for an instruction or an answer to continue.
  Vibe reads `hooks.toml` directly from the project.
- Rules live in `.rules/` — always-on conventions and good practices:
  - Quality gates: `pre-commit`, `pre-push`, `ci-gates`, `db-lint`
  - Language conventions: `.rules/<language>-conventions.md` (e.g., `.rules/go-conventions.md`)
  - **Architecture**: `.rules/clean-architecture.md`
  - **Code quality**: `.rules/clean-code.md`
  - **Testing**: `.rules/tdd.md`
  - **Git workflow**: `.rules/git-conventions.md`
- Skills live in `.vibe/skills/` — this project's skill set:
  - `orchestrate` — run the whole project OR feature flow (see workflows below)
  - **Step skills** (user-invocable):
    - `project-spec` — creates `docs/001-project-spec.md` (GLOBAL, one per project, includes git settings)
    - `setup-project` — automatically executes `tools new`/`tools apply` from project spec
    - `feature-spec` — creates `docs/features/<feature>/001-spec.md` + **git branch + draft PR opened immediately** (if git enabled)
    - `design` — creates technical design
    - `plan` — creates task plan
    - `implement` — implements with TDD
    - `verify` — runs tests and quality gates
    - `commit` — commits to **current branch** (feature branch if git enabled)
    - `pr` — updates the PR from **current branch to main** and confirms **all PR checks passed** (if git enabled)
  - **Rule-based skills** (model-only, not user-invocable):
    - `clean-architecture` — references `.rules/clean-architecture.md`
    - `clean-code` — references `.rules/clean-code.md`
    - `tdd` — references `.rules/tdd.md`
    - `git-conventions` — references `.rules/git-conventions.md`
    - These are loaded automatically by step skills when needed
  - **Tool skills**:
    - `sql-migrations` (Atlas: migrations/ + atlas.sum, atlas.hcl)
- Re-apply a stage: `tools apply <stage> --lang go --dir . [--force]`
  (build the CLI from the Tools repo: `go build -o bin/tools ./cmd/tools`).

## Git Workflow Settings

The project spec (`docs/001-project-spec.md`) contains **git settings** that control
the workflow:

```markdown
## Project Setup

- **Initialize Git**: yes/no
- **Git Enabled**: yes/no
- **Main Branch**: main (or custom)

## Git Workflow (if Git Enabled = yes)

- **Branch naming**: conventional commits (feat/_, fix/_, refactor/_, docs/_, chore/*)
- **Pull request target**: main (or custom)
- **Features create branches**: yes - Each feature creates its own branch
- **PR review required**: yes - All PRs must be reviewed before merging
```

**When `Git Enabled = yes`:**

- `setup-project` initializes git with `--git` flag
- `feature-spec` creates a new branch for each feature, pushes it, and **opens a draft PR immediately — before any work starts**
- `commit` commits to the current (feature) branch and pushes, keeping the PR current
- `pr` updates the existing PR and waits until **all PR checks pass** before the work is finished
- **All PRs must be reviewed and approved before merging**

**When `Git Enabled = no`:**

- No git operations are performed
- All work happens on the current branch
- No PRs are created automatically

## Rules vs Skills

### Rules (`.rules/`)

- **Always-on**: Enforced continuously, not just during specific steps
- **Conventions**: Define HOW things should be done
- **Enforcement**: Via hooks, CI gates, and code reviews
- **Examples**: clean-architecture, clean-code, tdd, git-conventions, ci-gates

### Skills (`.vibe/skills/`)

- **Process-driven**: Define WHAT steps to take and WHEN
- **Workflow**: Guide through specific tasks
- **Invocation**: Can be user-invocable or model-only
- **Examples**: project-spec, feature-spec, design, plan, implement, commit, pr, orchestrate

**Rule-based skills** (clean-architecture, clean-code, tdd, git-conventions) are
**model-only** (not user-invocable) and simply reference the corresponding rules
in `.rules/`. They exist to allow other skills to load them when needed.

## Project and Feature Specifications

### Global Project Specification (`docs/001-project-spec.md`)

- Created **once** per project using the `project-spec` skill
- Contains: project name, module path, language, framework, database, stages, **git settings**
- **Always available** as context for all features
- **Read-only** for feature development (only updated for project-wide changes)
- **Controls git workflow** for all features

### Feature Specifications (`docs/features/<feature>/001-spec.md`)

- Created **per feature** using the `feature-spec` skill
- Contains: feature name, description, user stories, acceptance criteria, technical requirements
- **References** `docs/001-project-spec.md` for global context and git settings
- **Creates git branch** if `Git Enabled = yes` in project spec
- Allows features to be developed independently while following project conventions

## Workflows

### Project Setup Flow (run once)

```
1. project-spec     → docs/001-project-spec.md   (global context + git settings)
2. setup-project    → docs/002-setup.md           (scaffold project)
3. design           → docs/003-design.md         (overall architecture)
4. plan             → docs/tasks/001-*.md, ...   (numbered task files in a subfolder)
5. implement        → docs/005-implementation.md
6. verify           → docs/006-verification.md
7. commit           → docs/008-commits.md        (commits to current branch)
8. pr               → docs/009-pr.md             (creates PR if git enabled)
```

Use `orchestrate` skill to run this entire flow automatically.

If `Git Enabled = yes`, the project will have git initialized and be ready for
feature development with branches and PRs.

### Feature Development Flow (run per feature)

```
1. feature-spec     → docs/features/<feature>/001-spec.md + git branch + **draft PR opened immediately** (if enabled)
2. design           → docs/features/<feature>/002-design.md
3. plan             → docs/features/<feature>/tasks/001-*.md, ...
4. implement        → docs/features/<feature>/004-implementation.md
5. verify           → docs/features/<feature>/005-verification.md
6. commit           → docs/features/<feature>/007-commits.md (commits to feature branch + pushes)
7. pr               → docs/features/<feature>/008-pr.md (updates PR + **all PR checks passed**)
```

Use `orchestrate` skill to run this flow, which will automatically:

- Detect existing `docs/001-project-spec.md`
- Check git settings
- Create feature branch if git enabled
- **Open a draft PR from the feature branch to main right after branch creation, before any work starts**
- Commit to feature branch (pushing after each commit so the PR stays current)
- **Confirm all PR checks passed before finishing**

### Git Branch Management

When `Git Enabled = yes`:

1. **Branch Creation + PR** (in `feature-spec`):
   - Reads git settings from `docs/001-project-spec.md`
   - Creates branch: `feat/<feature-name>`, `fix/<feature-name>`, etc.
   - Switches to the new branch
   - Saves previous branch to `.vibe/feature-branches/<feature-name>.branch`
   - **Pushes the branch and opens a draft PR to main immediately** (before any work starts), recording the PR number in `.vibe/feature-branches/<feature-name>.pr`

2. **Commit** (in `commit`):
   - Commits to the **current branch** (feature branch)
   - **Pushes after each commit** so the open PR stays current and CI re-runs

3. **PR Finalization** (in `pr`):
   - Updates the existing draft PR from feature branch to main (creates it only if missing)
   - Marks it ready for review once local gates are green
   - **Waits until all PR checks pass (`gh pr checks`)** — the work is not finished until they do
   - Writes PR info to `docs/features/<feature>/008-pr.md`

4. **After Merge**:
   ```bash
   # Return to previous branch
   git checkout <previous-branch>

   # Optionally delete feature branch
   git branch -d <feature-branch>
   ```

## Important: The Project Spec is the Single Source of Truth

All feature specifications **must reference** `docs/001-project-spec.md` for:

- Language and framework conventions
- Database configuration
- Quality gates and testing requirements
- **Git settings and workflow**
- Deployment constraints
- Practice skills to follow

This ensures consistency across all features in the project.

## Rules Directory Structure

```
.rules/
├── ci-gates.md           # CI/CD quality gates
├── clean-architecture.md # Architecture rules (was in skills)
├── clean-code.md          # Code quality rules (was in skills)
├── db-lint.md            # Database linting rules
├── git-conventions.md    # Git workflow rules (was in skills)
├── pre-commit.md         # Pre-commit hook configuration
├── pre-push.md           # Pre-push hook configuration
├── tdd.md                # TDD workflow rules (was in skills)
└── <language>/           # Language-specific rules
    └── <language>-conventions.md
```

## Git Configuration Reference

### Enable Git for a Project

In `docs/001-project-spec.md`:

```markdown
- **Git Enabled**: yes
- **Main Branch**: main
```

### Branch Naming Conventions

- `feat/<feature-name>` - New features
- `fix/<issue-name>` - Bug fixes
- `refactor/<description>` - Code refactoring
- `docs/<description>` - Documentation updates
- `chore/<description>` - Maintenance tasks

### PR Requirements

- ✅ All PRs are created as **draft** by default, **immediately after branch creation — before any implementation work**
- ✅ Every commit is pushed so the PR stays current
- ✅ **All PR checks (`gh pr checks`) must pass before the work is considered finished**
- ✅ PRs must be **reviewed and approved** before merging
- ✅ All **CI gates must pass** before merge
- ✅ PR targets the **main branch** (or custom if specified)
- ✅ PR contains **commit list** and **verification results**

### Git Commands

```bash
# Check current branch
git branch --show-current

# Create and switch to new branch
git checkout -b feat/my-feature

# Push branch to origin and open a draft PR immediately (before any work starts)
git push --set-upstream origin feat/my-feature
gh pr create --title "feat: add my feature" --body "..." --base main --head feat/my-feature --draft

# Push after each commit (keeps the PR current, CI re-runs)
git push

# Confirm all PR checks passed before finishing
gh pr checks <number>

# Return to previous branch
git checkout main
```
