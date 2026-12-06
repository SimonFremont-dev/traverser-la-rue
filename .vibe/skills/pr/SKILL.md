---
name: pr
description: Create a pull request from the current branch to the main branch (or specified target). Step 7 of the project/feature flow (orchestrated by the orchestrate skill).
input: docs/008-commits.md or docs/features/<feature>/007-commits.md
output: docs/009-pr.md or docs/features/<feature>/008-pr.md
---

# Pull Request

Create a pull request from the **current git branch** to the target branch (default: main).
This skill works for both project-level and feature-level PRs.

## When to use

- After committing changes to a feature branch
- When ready for code review
- When all verification gates are green

## Workflow

### 1. Check prerequisites

- Verify that the commits file exists and contains at least one commit
(`docs/008-commits.md`, or `docs/features/<feature>/007-commits.md` for a feature)
- Verify that git is initialized in the repository
- Check current branch: `git branch --show-current`

### 2. Determine PR type

**Project-level PR** (if on main or development branch):
- Usually not needed (changes are already on main)
- May be used for direct commits to main (not recommended)

**Feature-level PR** (if on feature branch, e.g., `feat/<name>`):
- Create PR from feature branch to main
- This is the **recommended workflow** when git is enabled

### 3. Check project spec for git settings

Read `docs/001-project-spec.md` to get:
- **Main Branch**: The target branch for PRs (default: main)
- **Git Enabled**: Confirm git workflow is active

### 4. Push the current branch

If this is a feature branch that hasn't been pushed yet:
```bash
git push --set-upstream origin <current-branch>
```

If the branch was already pushed, just ensure it's up to date:
```bash
git push
```

### 5. Create the PR

Use the GitHub CLI (`gh`) to create the PR:

```bash
# For feature branches
gh pr create --title "<title>" --body "<body>" --base <main-branch> --head <current-branch> [--draft]

# If not using gh, provide alternative commands for other Git providers
```

**PR Title**: The conventional commit headline from the first commit, or a summary

**PR Body**: Include:
- Summary of what the PR does
- List of commits from the commits file (`docs/008-commits.md` / feature `007-commits.md`)
- Verification results (gates table)
- Any specific notes for reviewers
- References to related issues or tickets

**Draft PR**: By default, create as draft (`--draft`) unless the user specifies ready-for-review

### 6. Write PR documentation

Create a PR documentation file:
- For project-level: `docs/009-pr.md`
- For feature-level: `docs/features/<feature>/008-pr.md`

Content:
```markdown
# Pull Request: <feature-name or description>

## Title
<PR title>

## Branch
- From: <current-branch>
- To: <main-branch>

## Commits
<List of commits from docs/008-commits.md or docs/features/<feature>/007-commits.md>

## Changes
<Summary of changes>

## Verification
<Include verification results from docs/006-verification.md or docs/features/<feature>/005-verification.md>

## Review Notes
<Any specific notes for reviewers>

## Status
- Draft: yes/no
- Ready for review: yes/no
```

### 7. Handle different scenarios

**Scenario 1: On feature branch with git enabled**
- Push feature branch to origin
- Create PR from feature branch to main
- Write PR info to `docs/features/<feature>/008-pr.md`

**Scenario 2: On main branch**
- Warn: "You're on main branch. Direct commits to main are not recommended."
- Option: Create PR from main to main (no-op, just documentation)
- Better: Ask if user wants to create a feature branch first

**Scenario 3: Git not enabled**
- Skip PR creation
- Just document what would have been in the PR
- User must manually create PR if needed

### 8. Post-PR actions

After PR is created:
- Provide the PR URL to the user
- Remind user to request reviews
- Remind user that PR must pass CI gates before merging
- Remind user to return to previous branch after merge: `git checkout <previous-branch>`

### 9. Integration with orchestrate

In the orchestrate flow, this is the final step:
- Pushes the current branch (if not already pushed)
- Creates PR to main (or specified target)
- Writes PR documentation
- Provides PR URL to user

## Important: Review Before Merge

When git is enabled:
- **All PRs must be reviewed and approved before merging**
- PRs are created as **draft** by default
- User must mark as "Ready for Review" when ready
- Main branch is **protected** from direct pushes
- All CI gates must pass before merge

## Git Commands Reference

```bash
# Check current branch
git branch --show-current

# Push current branch (set upstream if new)
git push --set-upstream origin <branch>

# Push existing branch
git push

# Create PR with GitHub CLI
gh pr create --title "..." --body "..." --base main --head <branch>

# View PRs
gh pr list

# Check PR status
gh pr view <number>
```
