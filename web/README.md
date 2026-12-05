# CV Builder Frontend

React 18 + TypeScript + Vite + Tailwind CSS frontend for the CV Builder application.

## Stack

- **React 18** + **TypeScript** (strict mode)
- **Vite 5** — dev server with proxy to Go backend, production build
- **Tailwind CSS 3** — utility-first styling
- **Zustand** — state management with persistence
- **Axios** — HTTP client with interceptors
- **React Router v6** — client-side routing
- **Vitest** + **MSW** + **Testing Library** — 392 tests

## Quick Start

```bash
npm ci            # install dependencies
npm run dev       # dev server on http://localhost:5173 (proxies /api → :8080)
```

The Go backend must be running on `http://localhost:8080` (run `make run` from the repo root).

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server with hot reload (port 5173) |
| `npm run build` | Production build → `dist/` |
| `npm test` | Run all tests (vitest, 392 tests) |
| `npm run test:coverage` | Tests with coverage report |
| `npm run type-check` | TypeScript type checking (tsc --noEmit) |
| `npm run lint` | ESLint on `src/` |
| `npm run lint:fix` | ESLint with auto-fix |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check formatting |
| `npm run preview` | Preview production build (port 4173) |

## Structure

```
src/
├── types/          # TypeScript type definitions (match Go models)
├── services/       # Axios API layer with interceptors
├── stores/         # Zustand store (nested slices, persistence)
├── hooks/          # Custom hooks (useApi, useProfiles, useSkills, ...)
├── components/     # React components
│   ├── common/     # Reusable UI (Button, Card, Input, Modal, ...)
│   ├── Layout/     # Header, Footer, Navigation, Layout
│   ├── Profile/    # ProfileSelector, ProfileCreator
│   ├── JobOffer/   # JobOfferLoader, UrlFetcher
│   ├── Keywords/   # KeywordDisplay, KeywordList
│   ├── Skills/     # SkillMatcher, SkillCard, SkillGrid, SkillAdder
│   └── Resume/     # ResumePreview, ResumeActions
├── pages/          # 4-step workflow pages
├── test/           # MSW handlers, setup, integration tests
├── App.tsx         # Main app with routing
├── main.tsx        # Entry point
└── index.css       # Tailwind directives + global styles
```

## Workflow

1. **Load Job Offer** — paste text, upload file, or fetch from URL
2. **Extracted Keywords** — view/edit keywords extracted from the offer
3. **Skill Matching** — match keywords against profile skills
4. **Resume Generation** — generate and download a tailored CV

## API Endpoints

All proxied to the Go backend at `/api` during development:

- `GET /api/profiles` — list profiles
- `POST /api/profiles` — create profile
- `GET /api/profiles/:id/skills` — list profile skills
- `POST /api/profiles/:id/skills` — add skill
- `POST /api/extract-keywords` — extract keywords from text
- `POST /api/match` — match profile to keywords
- `POST /api/resume/generate` — generate resume
- `GET /api/skills` — list all skills
- `GET /api/fetch-url?url=...` — fetch job offer from URL
- `GET /api/health` — health check

## Production

The production build (`npm run build`) outputs to `dist/`. The Go backend serves
these static files and handles SPA routing (all non-API routes serve `index.html`).
In Docker, the multi-stage Dockerfile builds the frontend and copies `dist/` into the
final image at `/app/web/dist`.
