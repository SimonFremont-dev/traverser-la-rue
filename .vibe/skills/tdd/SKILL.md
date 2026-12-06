---
name: tdd
description: Apply test-driven development workflow. References the always-on rules in .rules/tdd.md.
user-invocable: false
---

# TDD Skill

This skill ensures that test-driven development workflow is followed during implementation.

## How it works

The actual rules are defined in `.rules/tdd.md` and are **always-on**.
This skill simply references those rules and can be used by the `implement` skill
to ensure TDD compliance.

## Rules Location

All TDD rules are in: `.rules/tdd.md`

See that file for:
- The TDD cycle (Red → Green → Refactor)
- Test writing rules (structure, naming, AAA pattern)
- Test types (unit tests, integration tests)
- Test quality rules (coverage, performance, maintenance)
- CI integration
- Violations to catch in review

## When this skill is loaded

This skill is automatically loaded by:
- `implement` skill (to ensure TDD workflow during implementation)
- `verify` skill (to verify tests during verification)
- `orchestrate` skill (as part of the workflow)

It ensures that all code is developed following the TDD principles defined in the rules.
