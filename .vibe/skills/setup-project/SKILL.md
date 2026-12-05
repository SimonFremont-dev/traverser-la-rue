---
name: setup-project
description: Scaffold a new project or update an existing one from the global project specification. Reads docs/001-project-spec.md and executes Tools CLI commands automatically. Step 2 of the project flow (after project-spec, before design), orchestrated by the orchestrate skill.
input: docs/001-project-spec.md (required)
output: docs/002-setup.md
---

# Setup Project

This skill automates project scaffolding using the Tools CLI, eliminating the need
to manually run `tools new` or `tools apply` commands. It reads the global project
specification from `docs/001-project-spec.md`.

## When to use

- After `project-spec` has created `docs/001-project-spec.md` with the global project requirements
- When you want to bootstrap a new project from scratch
- When you want to add stages to an existing project
- **Note**: For feature development, use `feature-spec` instead (which references the project spec)

## Workflow

### For new projects (no existing project directory)

1. **Read** `docs/001-project-spec.md` to extract project parameters
2. **Check git settings**: Look for `Git Enabled` and `Initialize Git` in the spec
3. **Ask** the user to confirm or provide any missing parameters:
   - Project name
   - Module/import path
   - Language (go, node, python, react)
   - Database(s) (postgres, mysql, sqlite, or comma-separated)
   - Stages to include (dev, quality, build, cicd, kubernetes, ai, docs, database)
4. **Build** the Tools CLI if not already built: `go build -o bin/tools ./cmd/tools`
5. **Execute**: 
   - If `Git Enabled = yes`: `bin/tools new <name> --lang <lang> --module <module> --db <db> --stages <stages> --git`
   - If `Git Enabled = no`: `bin/tools new <name> --lang <lang> --module <module> --db <db> --stages <stages>`
6. **If git is enabled**, also configure git settings:
   - Set `core.hooksPath` to `githooks/` if quality stage was applied
   - Register AI hooks from `.hooks/hooks.json` into agent settings
7. **Write** `docs/002-setup.md` with:
   - The executed command
   - The created directory
   - List of applied stages
   - Git status (initialized: yes/no)
   - Any warnings or errors

### For existing projects (project directory exists)

1. **Detect** existing project in current directory
2. **Read** `docs/001-project-spec.md` for project context
3. **Ask** user which stages to add/update
4. **Execute**: `bin/tools apply <stage> --lang <lang> --db <db> --dir . [--force]` for each stage
5. **Write** `docs/002-setup.md` with applied changes

## Project Parameters Extraction

Parse `docs/001-project-spec.md` to extract these key-value pairs from the
**Technical Details** and **Project Setup** sections:

```markdown
## Technical Details

- **Project name**: `myapp`
- **Module/Import Path**: `github.com/me/myapp`
- **Language**: `go`
- **Database(s)**: `postgres,mysql`

## Project Setup

- **Stages to apply**: `dev,quality,build,cicd,kubernetes,ai,docs,database`
- **Initialize Git**: `yes`
- **Git Enabled**: `yes`
```

If the information is not in a parseable format, or if `docs/001-project-spec.md`
doesn't exist, **ask the user interactively** for each required parameter.

## Output: docs/002-setup.md

Write a markdown file with:

```markdown
# Project Setup

## Command Executed
```
bin/tools new myapp --lang go --module github.com/me/myapp --db postgres,mysql --stages dev,quality,build,cicd,kubernetes,ai,docs,database --git
```

## Result
- Created: `/path/to/myapp`
- Stages applied: dev, quality, build, cicd, kubernetes, ai, docs, database
- Git initialized: yes
- Git enabled: yes (features will create branches and PRs)
- Main branch: main
- Project spec: docs/001-project-spec.md (global context for all features)

## Git Configuration (if applicable)
- hooksPath: githooks/
- AI hooks registered: yes

## Next Steps
Proceed to [design](design) step to create the technical design.
For feature development, use [feature-spec](../feature-spec/SKILL.md) to create
feature-specific specifications that reference this project spec.
If Git Enabled = yes, features will automatically create branches and PRs.
```

## Integration with orchestrate

When used within the `orchestrate` skill flow for **project setup**:
1. `project-spec` -> creates `docs/001-project-spec.md` (global project context + git settings)
2. **`setup-project`** -> reads `docs/001-project-spec.md`, executes tools, creates `docs/002-setup.md`
3. `design` -> reads `docs/001-project-spec.md` and `docs/002-setup.md`, creates `docs/003-design.md`
4. Continue with plan, implement, verify, commit, pr

For **feature development**, use a separate feature flow:
1. `feature-spec` -> creates `docs/features/<feature>/001-spec.md` (references project-spec + git settings)
2. `feature-spec` also creates git branch if `Git Enabled = yes`
3. `design` -> creates `docs/features/<feature>/002-design.md`
4. Continue with plan, implement, verify, commit, pr

## Important Notes

- Requires the Tools repo to be available locally (either as a dependency or checked out)
- The `tools` binary must be built before execution
- If `docs/001-project-spec.md` is missing, prompt the user to create it using `project-spec` first
- For existing projects, use `tools apply` to add individual stages
- Always check for errors and report them clearly to the user
- The project spec (`docs/001-project-spec.md`) remains available for all features to reference
- If `Git Enabled = yes`, features will create branches named `feat/<feature-name>` and PRs to `main`
