# CI merge gates

Six required status checks on every pull request — `.github/workflows/ci.yml`,
documented in `PIPELINE.md`. All must stay green to merge into `main`; never
weaken them.

| #   | Gate                   | CI job       | Runs                                                                |
| --- | ---------------------- | ------------ | ------------------------------------------------------------------- |
| 1   | pre-checks (hygiene)   | `pre-checks` | `pre-commit run --all-files` + branch-name check                    |
| 2   | format                 | `format`     | `make fmt-check`                                                    |
| 3   | lint / static analysis | `lint`       | `make lint` (`make lint-report` prints the severity health summary) |
| 4   | security               | `security`   | gitleaks (secrets) + `make security` (dependency vulnerabilities)   |
| 5   | tests                  | `test`       | `make test`                                                         |
| 6   | build                  | `build`      | `make build` + `make docker-build`                                  |

Language specifics plug in through the `*_CMD` variables in `Makefile.lang`,
so the workflow stays generic.
