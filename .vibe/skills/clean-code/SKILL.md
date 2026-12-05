---
name: clean-code
description: Apply clean code practices. References the always-on rules in .rules/clean-code.md.
user-invocable: false
---

# Clean Code Skill

This skill ensures that clean code practices are applied during the workflow.

## How it works

The actual rules are defined in `.rules/clean-code.md` and are **always-on**.
This skill simply references those rules and can be used by other skills (like `implement`,
`verify`) to ensure code quality.

## Rules Location

All clean code rules are in: `.rules/clean-code.md`

See that file for:
- Naming conventions (intent-revealing, booleans, collections)
- Function and structure rules (size, parameters, control flow)
- Error handling and comments (why not what)
- Code quality discipline (formatting, refactoring)
- Violations to catch in review

## When this skill is loaded

This skill is automatically loaded by:
- `implement` skill (to ensure code quality during implementation)
- `verify` skill (to check code during verification)
- `orchestrate` skill (as part of the workflow)

It ensures that all code follows the clean code practices defined in the rules.
