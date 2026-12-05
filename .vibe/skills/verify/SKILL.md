---
name: verify
description: Run the tests and every enforced quality gate, and record the results. Step 5 of the project flow (orchestrated by the `orchestrate` skill).
input: docs/005-implementation.md or docs/features/<feature>/004-implementation.md
output: docs/006-verification.md or docs/features/<feature>/005-verification.md
---

# Verify

Read the input implementation file (`docs/005-implementation.md` or
`docs/features/<feature>/004-implementation.md`), then run the full local gate
set and write the verification file (`docs/006-verification.md` or
`docs/features/<feature>/005-verification.md`) with the results.

## Commands (see `.rules/ci-gates.md` for the CI equivalents)

- `make fmt` then `make fmt-check`
- `make lint` (and `make lint-report` for the severity health summary)
- `make security`
- `make test`
- `make build`
- `make db-lint` if migrations were added (see `.rules/db-lint.md`)

## What goes in the verification file

A table: gate → command → result (pass/fail) → notes. If anything fails, fix
the code and re-run; a step is only complete when every gate is green. End
with an explicit "all gates green: yes/no" line — the next step (`commit`)
requires yes.
