# traverser-la-rue frontend

React 19 + TypeScript + Vite SPA, built according to the `react` standards of the
[Tools](https://github.com/SimonFremont-dev/Tools) repo (`templates/bootstrap/react`).

## Structure

- `index.html` — Vite entry page
- `src/main.tsx` — React entry point
- `src/App.tsx` — 4-step workflow (load job offer → keywords → skill matching → resume)
- `src/api.ts` — typed wrappers around the Go API (`/api/*`)
- `src/matching.ts` — keyword ↔ database-skill matching (unit-tested)
- `src/components/` — step components, profile modal, loading overlay, toast
- `src/styles.css` — styles
- `static/` — **generated** build output (gitignored), served by the Go API at
  `/` (index.html) and `/static/*` (assets); Vite `base` is `/static/`

## Development

```bash
npm install
npm run dev          # Vite dev server
npm test             # vitest (jsdom)
npm run lint         # eslint (typescript-eslint + react-hooks)
npm run format       # prettier
npm run build        # tsc typecheck + vite build into static/
```

From the repo root: `make web-build` (build), `make test` (go + web tests),
`make lint` (golangci-lint + eslint), `make fmt-check`.

## API endpoints used

- `GET /api/profiles` / `POST /api/profiles` — profiles
- `GET /api/profiles/{id}/skills` / `POST /api/profiles/{id}/skills` — profile skills
- `POST /api/extract-keywords` — keyword extraction
- `GET /api/skills` — database skills
- `POST /api/resume/generate` — resume generation
- `GET /api/fetch-url?url=...` — fetch a job offer page
- `GET /api/health` — health check
