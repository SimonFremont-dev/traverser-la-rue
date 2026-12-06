---
name: design
description: Turn the project spec into a technical design — architecture, data model, API surface, ADRs. Step 3 of the project flow (after setup-project) or step 2 of feature flow (after feature-spec). Orchestrated by the orchestrate skill.
input: docs/001-project-spec.md (required for context), docs/002-setup.md or docs/features/<feature>/001-spec.md (one required)
output: docs/003-design.md or docs/features/<feature>/002-design.md
---

# Design

This skill creates a technical design based on specification files. It can operate
in two modes:

1. **Project-level design**: Reads `docs/001-project-spec.md` and `docs/002-setup.md`
2. **Feature-level design**: Reads `docs/001-project-spec.md` and `docs/features/<feature>/001-spec.md`

The `docs/001-project-spec.md` file provides the **global context** (language, database,
framework, conventions) that applies to all designs.

## When to use

- After `setup-project` has created the project structure (project-level design)
- After `feature-spec` has defined a feature (feature-level design)
- When you have a clear specification to design from

## Project-Level Design Mode

When `docs/002-setup.md` exists but no feature spec exists:
- Read `docs/001-project-spec.md` for global context
- Read `docs/002-setup.md` for project structure information
- Write `docs/003-design.md` with the overall project architecture

## Feature-Level Design Mode

When `docs/features/<feature>/001-spec.md` exists:
- Read `docs/001-project-spec.md` for global context (language, database, conventions)
- Read `docs/features/<feature>/001-spec.md` for feature-specific requirements
- Write `docs/features/<feature>/002-design.md` with the feature's technical design

## What goes in the design file

- **Architecture**: layers and module/package layout following the
  `clean-architecture` skill and the language rules in `.rules/`; record
  significant decisions as ADRs in `docs/adr/`. Consider the project structure
  that was set up in `docs/002-setup.md` (for project-level) or the feature
  requirements from the feature spec (for feature-level).
- **Data model**: entities and their relations; if a database is involved,
  the initial schema and the migration plan (see `sql-migrations` skill:
  `migrations/` + `atlas.sum`, one logical change per migration).
- **API surface**: endpoints/operations, request/response shapes, error model.
- **External dependencies**: what is called, timeouts, failure modes.
- **Open questions**: anything the spec leaves ambiguous, with the chosen
  default and how to revisit it.

Keep it short and decision-oriented: the goal is that the `docs/tasks/` files
can be written from this file alone.

## Context from project-spec

Always reference the global project specification for:
- Language and framework conventions
- Database schema conventions
- Quality gates and testing requirements
- Deployment constraints
- Practice skills (tdd, clean-code, clean-architecture)

Example reference in design files:
```markdown
This design follows the conventions established in [docs/001-project-spec.md](001-project-spec.md),
including the clean architecture layers and testing strategy.
```
