---
name: feature-spec
description: Interactively define a feature specification, referencing the project spec. Creates feature-specific spec files under docs/features/. If git is enabled, creates a new branch for the feature. Step 1 of the feature development flow.
input: user answers (interactive), docs/001-project-spec.md (required for context and git settings)
output: docs/features/<feature-name>/001-spec.md, git branch (if git enabled)
---

# Feature Specification

This skill creates a feature specification that references the global project
specification. The project spec (`docs/001-project-spec.md`) provides the global
context (language, database, conventions) and **git settings** that determine
if this feature should create a git branch.

## When to use

- When adding a new feature to an existing project
- When updating an existing feature
- When the project already has a `docs/001-project-spec.md` from the project setup
- **Must be run from the project root directory** (for git operations)

## Workflow

### 1. Verify project spec exists

Check if `docs/001-project-spec.md` exists in the current directory. If it doesn't:
- Error: Cannot create feature spec without project spec
- Prompt user to run `project-spec` first

### 2. Read project spec for context

Parse `docs/001-project-spec.md` to extract:
- Project name
- Language
- Database
- Framework
- **Git Enabled** (yes/no)
- **Main Branch** (default: main)
- Conventions (practice skills, etc.)

### 3. Ask feature-specific questions

Ask the user about the feature, batching related questions:

- **Feature name**: Short identifier (e.g., `user-authentication`, `payment-processing`)
  - This will be used for:
    - The spec file name: `docs/features/<feature-name>/001-spec.md`
    - The git branch name (if git enabled): `feat/<feature-name>`
- **Feature type**: `feature`, `bugfix`, `refactor`, `docs`, `chore` (for branch naming)
- **Feature description**: What this feature does and why it's needed
- **User stories**: Who uses this feature and what they can do with it
- **Acceptance criteria**: What must be true for this feature to be considered complete
- **Dependencies**: Other features, services, or external systems this feature depends on
- **Technical requirements**: Specific libraries, APIs, or technologies needed
- **Data requirements**: New database tables, fields, or data migrations needed
- **Security considerations**: Authentication, authorization, data privacy needs
- **Performance requirements**: Expected load, latency, throughput
- **Error handling**: How errors should be handled and communicated
- **Testing strategy**: How this feature will be tested (unit, integration, E2E)

### 4. Create git branch (if git enabled)

**If `Git Enabled = yes` in project spec:**

1. Check if we're in a git repository: `git rev-parse --is-inside-work-tree`
2. Check current branch: `git branch --show-current`
3. **Save current branch** to return to later: `git stash` or remember it
4. **Determine branch name** based on feature type:
   - `feature` → `feat/<feature-name>`
   - `bugfix` → `fix/<feature-name>`
   - `refactor` → `refactor/<feature-name>`
   - `docs` → `docs/<feature-name>`
   - `chore` → `chore/<feature-name>`
5. **Create and switch to new branch**:
   ```bash
   git checkout -b <branch-name>
   ```
6. **Write branch info** to a tracking file: `.vibe/feature-branches/<feature-name>.branch`
   containing the previous branch name for later return

**If `Git Enabled = no`:**
- Skip branch creation
- All work happens on the current branch

### 5. Write the feature spec

Create `docs/features/<feature-name>/001-spec.md` with a structured format:

```markdown
# Feature: <feature-name>

## Overview
<feature description>

## Context
- **Project**: <project name from project-spec>
- **Language**: <language from project-spec>
- **Database**: <database from project-spec>
- **Framework**: <framework from project-spec>
- **Git Branch**: <branch-name> (if git enabled)
- **Type**: <feature type>

## User Stories
- As a <role>, I want to <action> so that <benefit>
- ...

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2
- ...

## Technical Requirements
- Libraries: <list>
- APIs: <list>
- External services: <list>

## Data Requirements
- New tables: <list>
- Schema changes: <description>
- Migrations: <yes/no>

## Dependencies
- Other features: <list>
- Services: <list>

## Security
- Authentication: <requirements>
- Authorization: <requirements>
- Data privacy: <requirements>

## Performance
- Expected load: <description>
- Latency requirements: <description>
- Throughput: <description>

## Error Handling
- Error scenarios: <list>
- Error messages: <description>
- Recovery: <description>

## Testing
- Unit tests: <description>
- Integration tests: <description>
- E2E tests: <description>

## Git Information
- Branch: <branch-name>
- Base branch: <main branch from project-spec>
- PR target: <main branch>
```

### 6. Reference the project spec

The feature spec should explicitly reference the project spec for global context:
```markdown
See [docs/001-project-spec.md](../../001-project-spec.md) for global project conventions,
language rules, and quality gates that apply to this feature.
```

### 7. Integration with orchestrate

For feature development, the orchestrate flow becomes:
1. **feature-spec** → `docs/features/<feature>/001-spec.md` + git branch (if enabled)
2. **design** → `docs/features/<feature>/002-design.md` (reads feature spec + project spec)
3. **plan** → `docs/features/<feature>/tasks/001-*.md, ...`
4. **implement** → `docs/features/<feature>/004-implementation.md`
5. **verify** → `docs/features/<feature>/005-verification.md`
6. **commit** → commits to current branch (feature branch if git enabled)
7. **pr** → creates PR from current branch to main (if git enabled)

### 8. Returning to previous branch

If git is enabled and a branch was created, provide instructions for returning
to the previous branch after the feature is complete:

```bash
# After PR is merged or feature is complete:
git checkout <previous-branch>
# Optionally delete the feature branch:
git branch -d <branch-name>
```

The previous branch name is stored in `.vibe/feature-branches/<feature-name>.branch`

## Important: Git Workflow

When `Git Enabled = yes` in the project spec:

1. **This skill** creates a new branch for the feature
2. **All subsequent work** (design, plan, implement, verify) happens on this branch
3. **commit skill** commits changes to the current (feature) branch
4. **pr skill** creates a PR from the feature branch to `main`
5. **PR must be reviewed and approved** before merging
6. After merge, return to the previous branch

This ensures:
- Main branch always remains stable
- All changes can be reviewed before merging
- Git history remains clean and organized
- Multiple features can be developed in parallel

## Feature directory structure

Feature specifications and their related documents should be organized under:
```
docs/features/
└── <feature>/
    ├── 001-spec.md
    ├── 002-design.md
    ├── tasks/
    │   ├── 001-<task>.md
    │   └── ...
    ├── 004-implementation.md
    ├── 005-verification.md
    ├── 006-debug-analysis.md
    ├── 007-commits.md
    └── 008-pr.md
```

Each feature gets its own folder; files inside are numbered by step.

## Relationship with project-spec

- **project-spec**: Global, one per project, contains language, database, framework, conventions, git settings
- **feature-spec**: Feature-specific, many per project, contains feature requirements and context

The feature-spec skill **requires** `docs/001-project-spec.md` to exist and uses it
for global context, git settings, and conventions.
