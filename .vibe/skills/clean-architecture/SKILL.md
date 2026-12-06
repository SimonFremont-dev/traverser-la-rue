---
name: clean-architecture
description: Apply clean architecture rules to the codebase. References the always-on rules in .rules/clean-architecture.md.
user-invocable: false
---

# Clean Architecture Skill

This skill ensures that clean architecture rules are applied during the workflow.

## How it works

The actual rules are defined in `.rules/clean-architecture.md` and are **always-on**.
This skill simply references those rules and can be used by other skills (like `design`,
`implement`) to ensure architecture compliance.

## Rules Location

All clean architecture rules are in: `.rules/clean-architecture.md`

See that file for:
- The dependency rule
- Layers (domain, use cases, interface adapters, frameworks)
- Ports and adapters pattern
- Dependency injection
- Practical rules and violations

## When this skill is loaded

This skill is automatically loaded by:
- `design` skill (to ensure architecture compliance)
- `implement` skill (to follow architecture during implementation)
- `orchestrate` skill (as part of the workflow)

It ensures that all code follows the clean architecture principles defined in the rules.
