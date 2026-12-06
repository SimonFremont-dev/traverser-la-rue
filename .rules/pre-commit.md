# pre-commit hook — hygiene + conventional commits

Enforced by `.pre-commit-config.yaml` (pre-commit framework):

- On every commit: `trailing-whitespace`, `end-of-file-fixer`, `check-yaml`,
  `check-json`, `check-merge-conflict`.
- On `commit-msg`: `conventional-pre-commit` (conventionalcommits.org v1.0.0) —
  see the `git-conventions` skill for the format.

- Locally: `pre-commit run --all-files` (or commit with the hook installed).
- In CI: the `pre-checks` gate runs `pre-commit run --all-files` on every PR
  (`.github/workflows/ci.yml`).
