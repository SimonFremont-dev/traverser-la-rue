---
name: pr
description: Finalize the PR for the current branch — update the draft PR opened at feature-spec time, then confirm all PR checks passed before the work is finished. Step 7 of the project/feature flow (orchestrated by the orchestrate skill).
input: docs/008-commits.md or docs/features/<feature>/007-commits.md
output: docs/009-pr.md or docs/features/<feature>/008-pr.md
---

# Pull Request

Finalize the pull request for the **current git branch** targeting the main branch
(default: main). In the feature flow, a **draft PR was already opened by
feature-spec before any work started**; this step updates it and — before the
work is considered finished — confirms that **all PR checks passed**.
This skill works for both project-level and feature-level PRs.

## When to use

- As the final step, after committing changes to a feature branch
- When all local verification gates are green
- Before declaring the work finished: all PR checks must have passed

## Workflow

### 1. Check prerequisites

- Verify that the commits file exists and contains at least one commit
(`docs/008-commits.md`, or `docs/features/<feature>/007-commits.md` for a feature)
- Verify that git is initialized in the repository
- Check current branch: `git branch --show-current`
- **Find the existing PR** for the current branch (opened by feature-spec):
  ```bash
  gh pr list --head <current-branch> --json number,url,title,isDraft,state
  ```
  The PR number may also be stored in `.vibe/feature-branches/<feature>.pr`.
  If no PR exists yet (e.g. project-level flow), create one as draft in step 5.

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

### 5. Update the existing PR (or create it if missing)

**If a draft PR already exists for this branch** (opened by feature-spec before
any work started) — update it instead of creating a duplicate:

```bash
gh pr edit <number> --title "<title>" --body "<body>"
```

**If no PR exists yet**, create one with the GitHub CLI (`gh`):

```bash
# For feature branches
gh pr create --title "<title>" --body "<body>" --base <main-branch> --head <current-branch> --draft

# If not using gh, provide alternative commands for other Git providers
```

**When all local gates are green** ("all gates green: yes" in the verification
file), mark the PR ready for review:

```bash
gh pr ready <number>
```

**PR Title**: The conventional commit headline from the first commit, or a summary

**PR Body**: Include:
- Summary of what the PR does
- List of commits from the commits file (`docs/008-commits.md` / feature `007-commits.md`)
- Verification results (gates table)
- Any specific notes for reviewers
- References to related issues or tickets

**Draft PR**: Created as draft (`--draft`) by default; marked ready for review once local gates are green

### 6. Confirm all PR checks passed (required before finishing)

The work is **not finished until every PR check is green**:

```bash
# One-shot view of all checks
gh pr checks <number>

# Block until all checks complete, then report
gh pr checks <number> --watch
```

- Poll `gh pr checks <number>` until every required check reports `pass`.
  Do not finish while any check is `failing` or still `pending`.
- If any check fails: fetch the failing job logs
  (`gh run view <run-id> --log-failed`), hand them to the `help-debug` skill,
  fix the issue, commit (the `commit` skill pushes, so CI re-runs on the PR),
  and poll `gh pr checks <number>` again. Repeat until all checks pass.
- Only then write the PR documentation with `all PR checks passed: yes`.

### 7. Write PR documentation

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

## PR Checks
<Results of `gh pr checks <number>` — every required check must show pass>

## Review Notes
<Any specific notes for reviewers>

## Status
- Draft: yes/no
- Ready for review: yes/no
- all PR checks passed: yes/no
```

### 8. Handle different scenarios

**Scenario 1: On feature branch with git enabled**
- Push feature branch to origin
- Update the existing draft PR (opened at feature-spec time) from feature branch to main
- Confirm all PR checks passed (`gh pr checks`)
- Write PR info to `docs/features/<feature>/008-pr.md`

**Scenario 2: On main branch**
- Warn: "You're on main branch. Direct commits to main are not recommended."
- Option: Create PR from main to main (no-op, just documentation)
- Better: Ask if user wants to create a feature branch first

**Scenario 3: Git not enabled**
- Skip PR creation
- Just document what would have been in the PR
- User must manually create PR if needed

### 9. Post-PR actions

After the PR is ready and all checks passed:
- Provide the PR URL to the user
- Remind user to request reviews
- Remind user that the PR must be reviewed, approved, and all PR checks green before merging
- Remind user to return to previous branch after merge: `git checkout <previous-branch>`

### 10. Integration with orchestrate

In the orchestrate flow, this is the final step:
- Pushes the current branch (if not already pushed)
- Updates the existing draft PR to main (or specified target), or creates it if missing
- Waits until **all PR checks pass** (`gh pr checks`) — the flow is not finished until they do
- Writes PR documentation with the check results
- Provides PR URL to user

## Important: Review Before Merge

When git is enabled:
- **The PR is opened as a draft immediately after the branch is created, before any implementation work**
- Every commit is pushed so the PR stays current and CI re-runs
- **All PR checks (`gh pr checks`) must pass before the work is considered finished**
- **All PRs must be reviewed and approved before merging**
- User must mark as "Ready for Review" once local gates are green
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

# Check PR CI checks (all must pass before finishing)
gh pr checks <number>
gh pr checks <number> --watch
```
