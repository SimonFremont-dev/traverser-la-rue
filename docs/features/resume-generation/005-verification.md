# Verification — Resume Generation

All gates green on branch `feat/resume-generation` (draft PR #23):

- `go test ./...` — 7 packages ok (api, config, keyword, repository, resume,
  service, sync)
- `golangci-lint run --new-from-rev=178ba4f ./...` (pre-commit gate) — 0 issues
- `npx tsc --noEmit` — clean
- `npx eslint src` — clean; `npx prettier --check src` — clean
- `npx vitest run` — 90 passed, 0 failed
- `npx playwright test` — 8 passed (incl. 2 new resume-generation flows)
- `npm run build` — web/static rebuilt
