---
name: git-conventions
description: Apply git conventions for commits and branches. References the always-on rules in .rules/git-conventions.md.
user-invocable: false
---

# Git Conventions Skill

This skill ensures that git conventions are followed for commits and branches.

## How it works

The actual conventions are defined in `.rules/git-conventions.md` and are **always-on**.
They are enforced by:
- Pre-commit hooks (validates commit messages)
- Pre-push hooks (validates branch names)
- CI gates (validates both)

This skill simply references those rules and can be used by other skills to ensure
git compliance.

## Rules Location

All git conventions are in: `.rules/git-conventions.md`

See that file for:
- Conventional Commits v1.0.0 specification
- Commit message format, types, and examples
- Conventional Branch Names
- Branch format, types, and examples
- Branch management workflow
- Pull request requirements

## Enforcement

These conventions are enforced by:
- `.rules/pre-commit.md` (commit message validation)
- `.rules/pre-push.md` (branch name validation)
- `.rules/ci-gates.md` (CI gate definitions)
- `githooks/` directory (hook implementations)

## When this skill is loaded

This skill is automatically loaded by:
- `commit` skill (to ensure conventional commit messages)
- `pr` skill (to ensure conventional branch names and PR format)
- `feature-spec` skill (to create properly named branches)
- `orchestrate` skill (as part of the workflow)

It ensures that all git operations follow the conventions defined in the rules.
