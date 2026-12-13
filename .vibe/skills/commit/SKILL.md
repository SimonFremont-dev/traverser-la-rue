---
name: commit
description: Commit the verified changes with a conventional commit message to the current branch (feature branch if git enabled). Step 6 of the project/feature flow (orchestrated by the orchestrate skill).
input: docs/006-verification.md or docs/features/<feature>/005-verification.md
output: docs/008-commits.md (project) or docs/features/<feature>/007-commits.md (feature)
---

# Commit

Commit changes to the **current git branch**. This skill works for both:
- Project-level commits (to main or development branch)
- Feature-level commits (to feature branches when git is enabled)

## When to use

- After verification passes (all gates green)
- When ready to save work to the current branch
- For both project and feature development

## Workflow

### 1. Check verification status

Read the input `docs/006-verification.md` (or `docs/features/<feature>/005-verification.md`).
**Refuse to commit unless it ends with "all gates green: yes".**

### 2. Determine current branch

Check the current git branch:
```bash
git branch --show-current
```

This will be:
- `main` or another base branch (for project-level work)
- `feat/<feature-name>` or similar (for feature work when git enabled)

### 3. Stage changes

Stage all changes for commit:
```bash
git add -A
```

Or for more control, stage specific files. Ask the user if they want to:
- Stage all changes (`git add -A`)
- Stage only tracked files (`git add -u`)
- Select specific files to stage

### 4. Create commit message

Create a **conventional commit** message based on the feature spec or project context:

**Format**: `<type>[scope]: <description>`

**Types**:
- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (white-space, formatting, etc.)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests
- `chore`: Changes to the build process or auxiliary tools
- `revert`: Reverts a previous commit
- `WIP`: Work in progress

**Scope** (optional): The part of the codebase affected (e.g., `auth`, `api`, `db`)

**Description**: Imperative, lowercase, no trailing period

If this is a feature commit, use the feature name or type from the feature spec.
If this is a project commit, determine the type based on the changes.

**Breaking changes**: Add `!` after the type/scope for breaking changes

**Examples**:
```
feat(auth): add user authentication
fix(api): handle null values in response
chore: update dependencies
feat: add payment processing
```

### 5. Commit to current branch

Commit the changes to the **current branch**:
```bash
git commit -m "<conventional commit message>"
```

### 6. Append to commits log

Append an entry to `docs/008-commits.md` (project-level) or
`docs/features/<feature>/007-commits.md` (feature-level), creating it if missing:
```markdown
- <sha> <type>(<scope>): <description> — verified: all gates green
```

Where `<sha>` is the full commit hash from `git rev-parse HEAD`.

### 7. Handle feature branches

**If on a feature branch** (e.g., `feat/<feature-name>`):
- The commit goes to the feature branch
- **Push immediately** so the draft PR (opened at feature-spec time) stays current and CI re-runs:
  ```bash
  git push
  ```

**If on main branch**:
- Warn the user: "You're committing directly to main. Consider creating a feature branch first."
- Still allow the commit if the user confirms

### 8. Integration with orchestrate

In the orchestrate flow, this step:
- Reads verification.md (or feature verification)
- Commits to the current branch
- Pushes the current branch (the draft PR opened at feature-spec time stays current)
- Appends to docs/008-commits.md (project) or docs/features/<feature>/007-commits.md (feature)
- Next step: pr (which updates the existing PR and confirms all PR checks passed)

### 9. Conventional commit validation

The commit message will be validated by the `conventional-pre-commit` hook
(`.rules/pre-commit.md`). If the hook fails, re-prompt for a valid message.

## Important: Branch Awareness

This skill **commits to the current branch**, which could be:
- A feature branch (`feat/<name>`, `fix/<name>`, etc.)
- The main branch
- Any other branch

**Best practice**: 
- Always develop features on their own branches
- Open a draft PR as soon as the branch exists (feature-spec does this)
- Push the feature branch after every commit so the PR stays current
- Merge PR to main only after review and with all PR checks green

## Git Commands Reference

```bash
# Check current branch
git branch --show-current

# Stage all changes
git add -A

# Create commit
git commit -m "feat: add new feature"

# Get commit hash
git rev-parse HEAD

# View commit
git show <hash>
```
