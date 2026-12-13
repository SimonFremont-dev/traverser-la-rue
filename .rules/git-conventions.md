# Git Conventions

These conventions define the git workflow for this project. They are **always-on**
and enforced by pre-commit hooks, pre-push hooks, and CI gates.

## Conventional Commits v1.0.0

All commit messages MUST follow the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) specification.

### Commit Message Format

```
<type>[optional scope][optional !]: <description>

[optional body]

[optional footer(s)]
```

### Types

The following types MUST be used:

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (white-space, formatting, missing semi-colons, etc.)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `build`: Changes that affect the build system or external dependencies (example scopes: gulp, broccoli, npm)
- `ci`: Changes to CI configuration files and scripts (example scopes: Travis, Circle, BrowserStack, SauceLabs)
- `chore`: Other changes that don't modify src or test files
- `revert`: Reverts a previous commit

### Breaking Changes

- Add `!` after the type/scope to indicate a breaking change
- Example: `feat(api)!: change user endpoint`
- Breaking changes MUST be documented in the commit body

### Scope

- Optional, but recommended when it adds clarity
- Example: `feat(auth): add login endpoint`
- Example: `fix(api): handle null values`

### Description

- MUST be in imperative mood ("add" not "added", "fix" not "fixed")
- MUST be lowercase
- MUST NOT have a trailing period
- MUST be a concise summary of the change

### Examples

```
feat: add user authentication
feat(api): add login endpoint
fix: handle null values in JSON parsing
fix(api): handle null values in response
docs: update README with setup instructions
docs(readme): update setup instructions
refactor: extract user validation logic
refactor(auth): extract validation logic
perf: optimize database queries
perf(db): optimize user queries
test: add user creation tests
test(user): add creation tests
chore: update dependencies
chore(deps): update npm packages
revert: undo user endpoint changes
feat(api)!: change user endpoint to /v2/users
```

### Enforcement

- **Pre-commit hook**: Validates commit message format
- **Location**: `.rules/pre-commit.md` defines the hook
- **Hook file**: `githooks/pre-commit` (activated by `tools new --git` or `make hooks`)
- **CI gate**: `pre-checks` gate in `.rules/ci-gates.md`

## Conventional Branch Names

All branches MUST follow the [Conventional Branch](https://conventionalbranch.org/) naming convention.

### Branch Format

```
<type>/<short-description>
```

### Types

Use the same types as commit messages:

- `feat/`: New features
- `fix/`: Bug fixes
- `docs/`: Documentation updates
- `style/`: Code style changes
- `refactor/`: Code refactoring
- `perf/`: Performance improvements
- `test/`: Test-related changes
- `build/`: Build system changes
- `ci/`: CI configuration changes
- `chore/`: Maintenance tasks

### Description

- MUST be short and descriptive
- Use hyphens to separate words
- Lowercase only
- No special characters (except hyphens)

### Examples

```
feat/user-authentication
feat/api/user-login
fix/crash-on-startup
fix/api/null-handling
refactor/user-service
refactor/db/query-builder
docs/update-readme
chore/update-dependencies
```

### Enforcement

- **Pre-push hook**: Validates branch name format
- **Location**: `.rules/pre-push.md` defines the hook
- **Hook file**: `githooks/pre-push` (activated by `tools new --git` or `make hooks`)
- **CI gate**: `pre-checks` gate in `.rules/ci-gates.md`
- **Exempt branches**: `main`, `master`, `develop`, and other protected branches

## Branch Management

### Main Branch

- Default branch: `main` (can be customized in project spec)
- Protected from direct pushes
- All PRs must target this branch (or custom if specified)

### Feature Branches

- Created from `main`
- Named: `feat/<description>`
- One PR per branch
- PR must be reviewed and approved before merging
- Can be rebased or merged (project preference)

### Bug Fix Branches

- Created from `main`
- Named: `fix/<description>`
- One PR per branch
- PR must be reviewed and approved before merging

### Other Branch Types

- `refactor/<description>`: Code refactoring
- `docs/<description>`: Documentation updates
- `chore/<description>`: Maintenance tasks

## Workflow

### Creating a New Feature

1. **Create branch**: `git checkout -b feat/user-authentication`
2. **Push and open a draft PR immediately — before making any changes**, so CI runs on every push from the first commit:
   ```bash
   git push --set-upstream origin feat/user-authentication
   gh pr create --base main --head feat/user-authentication --draft
   ```
3. **Make changes**: Implement the feature
4. **Commit and push after each commit** (keeps the PR current, CI re-runs):
   ```bash
   git commit -m "feat(auth): add login endpoint"
   git push
   ```
5. **Before finishing, confirm all PR checks passed**: `gh pr checks <number>` — every check must be green; the work is not finished until they are

### Creating a Bug Fix

1. **Create branch**: `git checkout -b fix/crash-on-startup`
2. **Push and open a draft PR immediately — before making any changes**, so CI runs on every push from the first commit:
   ```bash
   git push --set-upstream origin fix/crash-on-startup
   gh pr create --base main --head fix/crash-on-startup --draft
   ```
3. **Make changes**: Fix the bug
4. **Commit and push after each commit** (keeps the PR current, CI re-runs):
   ```bash
   git commit -m "fix(api): handle null values in response"
   git push
   ```
5. **Before finishing, confirm all PR checks passed**: `gh pr checks <number>` — every check must be green; the work is not finished until they are

### After PR Merge

1. **Delete local branch**: `git branch -d feat/user-authentication`
2. **Delete remote branch**: `git push origin --delete feat/user-authentication`
3. **Return to main**: `git checkout main`
4. **Pull latest**: `git pull`

## Pull Requests

### PR Requirements

- **Draft by default**: All PRs created as draft
- **Opened early**: The draft PR is opened immediately after branch creation, before any implementation work starts
- **Kept current**: Every commit is pushed so the PR stays up to date and CI re-runs
- **Checks green before finishing**: All PR checks (`gh pr checks <number>`) must pass before the work is considered finished
- **Review required**: Must be reviewed and approved before merging
- **CI gates**: All CI merge gates must pass
- **Target branch**: main (or custom if specified in project spec)

### PR Content

- **Title**: Conventional commit style (first commit message or summary)
- **Body**:
  - Summary of changes
  - List of commits
  - Verification results
  - Screenshots (if applicable)
  - Breaking changes (if any)
- **Linked issues**: Reference any related issues or tickets

### PR Commands (GitHub CLI)

```bash
# Create PR (draft)
gh pr create --title "feat: add user auth" --body "..." --base main --head feat/user-auth --draft

# Mark as ready for review
gh pr ready <number>

# View PR
gh pr view <number>

# List PRs
gh pr list

# Check PR CI checks — all must pass before the work is finished
gh pr checks <number>
gh pr checks <number> --watch
```

## Violations to Catch in Review

❌ Commit message doesn't follow conventional commits format
❌ Branch name doesn't follow conventional branch format
❌ Direct push to main branch
❌ PR not created as draft
❌ PR not opened before implementation work starts
❌ Work finished with failing or pending PR checks
❌ PR without description or commit list
❌ Multiple features in one PR
❌ PR targets wrong branch

## Enforcement

These conventions are **always-on** and enforced by:

- **Pre-commit hook**: Validates commit messages
- **Pre-push hook**: Validates branch names
- **CI gates**: Validates both in `pre-checks` gate
- **Code reviews**: Manual validation during PR review

See:

- `.rules/pre-commit.md` for commit hook configuration
- `.rules/pre-push.md` for branch hook configuration
- `.rules/ci-gates.md` for CI gate definitions
- `githooks/` directory for hook implementations
