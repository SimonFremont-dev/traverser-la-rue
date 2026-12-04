# Commit History

## Feature: devops-cicd

### chore(devops-cicd): Add PostgreSQL service to CI workflow
- Add PostgreSQL service container to test job
- Configure health checks for PostgreSQL
- Set SQL_DSN environment variable for tests

### chore(devops-cicd): Enhance security scanning configuration
- Split security job into separate steps (gitleaks, govulncheck, npm audit)
- Add custom .gitleaks.toml configuration
- Ensure all scans fail on high/critical findings

### chore(devops-cicd): Add dependency caching for build optimization
- Cache Go modules (~/go/pkg/mod, go.sum)
- Cache Node.js modules (web/node_modules)
- Use hash of lock files for cache keys
- Add restore-keys for partial cache hits

### chore(devops-cicd): Optimize Dockerfile
- Add -ldflags="-s -w" to strip debug symbols
- Replace wget with curl for smaller image
- Combine RUN commands for better layer caching
- Create directories in single RUN command
- Image size reduced to ~23MB (target: <100MB)

### chore(devops-cicd): Add health checks to docker-compose
- Add healthcheck to app service
- Use curl-based health check consistent with Dockerfile
- Configure depends_on with condition: service_healthy

### docs(devops-cicd): Add design and plan documents
- Add docs/features/devops-cicd-design.md
- Add docs/features/devops-cicd-plan.md
- Document all design decisions and implementation plans

## feat/react-frontend - React Frontend Setup

**Commit**: 00c37c6
**Date**: $(date)
**Branch**: feat/react-frontend
**PR**: [feat/react-frontend](https://github.com/SimonFremont-dev/traverser-la-rue/compare/main...feat/react-frontend)

### Summary
Set up modern React 18+ frontend with Vite, TypeScript, Tailwind CSS, and Zustand.

### Changes
- Created project specification (docs/project-spec.md)
- Created feature specification (docs/features/react-frontend-spec.md)
- Set up Vite + React + TypeScript project structure
- Configured Tailwind CSS with custom theme
- Created comprehensive TypeScript type definitions
- Set up API service layer with Axios
- Implemented Zustand store with persistence
- Created placeholder App.tsx with 4-step workflow
- Configured development proxy to Go backend
- Added ESLint and Prettier configuration

### Files
- **New**: docs/project-spec.md, docs/features/react-frontend-spec.md
- **New**: web/package.json, web/vite.config.ts, web/tailwind.config.js
- **New**: web/postcss.config.js, web/tsconfig.json, web/tsconfig.node.json
- **New**: web/.eslintrc.cjs, web/.prettierrc
- **New**: web/src/main.tsx, web/src/App.tsx, web/src/index.html, web/src/index.css
- **New**: web/src/types/index.ts, web/src/services/api.ts
- **New**: web/src/stores/useAppStore.ts, web/src/stores/index.ts
- **Modified**: web/package.json (dependencies), web/tsconfig.json

### Testing
- Development: `cd web && npm install && npm run dev`
- Production: `cd web && npm run build`
- Linting: `npm run lint && npm run format:check && npm run type-check`

### Notes
This is the foundation for migrating the frontend from vanilla TypeScript to React. The existing vanilla frontend in web/static/ remains untouched for backward compatibility.

---
