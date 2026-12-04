# Pull Request: feat/react-frontend

**Status**: Draft
**Branch**: feat/react-frontend
**Base Branch**: main
**Author**: Mistral Vibe (via SimonFremont-dev)
**Created**: $(date)

## Overview

This PR upgrades the CV Builder frontend from vanilla TypeScript to a modern React 18+ application with TypeScript, Tailwind CSS, Zustand state management, and Vite build tool.

## Changes

### New Features
- ✅ Complete React 18+ frontend setup with TypeScript
- ✅ Vite build tool with development proxy to Go backend
- ✅ Tailwind CSS for styling with custom theme
- ✅ Zustand for state management with persistence
- ✅ Axios for HTTP requests with interceptors
- ✅ React Router v6 for client-side routing
- ✅ Comprehensive TypeScript types matching Go backend models
- ✅ API service layer with proper error handling
- ✅ Custom hooks for reusable logic (to be implemented)
- ✅ Component library structure (to be implemented)

### Documentation
- ✅ Project specification (docs/project-spec.md)
- ✅ Feature specification (docs/features/react-frontend-spec.md)
- ✅ Git branch tracking (.vibe/feature-branches/react-frontend.branch)

### Configuration
- ✅ Vite configuration (vite.config.ts)
- ✅ Tailwind CSS configuration (tailwind.config.js)
- ✅ PostCSS configuration (postcss.config.js)
- ✅ TypeScript configuration (tsconfig.json, tsconfig.node.json)
- ✅ ESLint configuration (.eslintrc.cjs)
- ✅ Prettier configuration (.prettierrc)
- ✅ Updated package.json with all dependencies

### Files Created
```
docs/project-spec.md
    → Global project specification

docs/features/react-frontend-spec.md
    → Feature specification for React upgrade

.vibe/feature-branches/react-frontend.branch
    → Previous branch tracking

web/package.json
    → npm dependencies and scripts

web/vite.config.ts
    → Vite build configuration with proxy

web/tailwind.config.js
    → Tailwind CSS theme and plugins

web/postcss.config.js
    → PostCSS configuration

web/tsconfig.json
    → TypeScript configuration for source

web/tsconfig.node.json
    → TypeScript configuration for Vite

web/.eslintrc.cjs
    → ESLint configuration for React

web/.prettierrc
    → Prettier formatting configuration

web/src/main.tsx
    → React entry point

web/src/App.tsx
    → Main app with React Router and 4-step workflow

web/src/index.html
    → HTML template with Tailwind and Google Fonts

web/src/index.css
    → Global CSS with Tailwind directives and custom styles

web/src/types/index.ts
    → TypeScript type definitions for all backend models

web/src/services/api.ts
    → Axios-based API service layer

web/src/stores/useAppStore.ts
    → Zustand store with state management

web/src/stores/index.ts
    → Store exports
```

### Files Modified
- `web/package.json` - Updated dependencies and scripts
- `web/tsconfig.json` - Updated TypeScript configuration

## What's Included in This PR

### ✅ Completed
1. **Project Setup**: All configuration files created
2. **Type Definitions**: Comprehensive TypeScript types matching Go models
3. **API Layer**: Axios service with proper error handling
4. **State Management**: Zustand store with persistence
5. **Basic App Structure**: Main App.tsx with routing and placeholder components
6. **Styling**: Tailwind CSS configured with custom theme
7. **Build System**: Vite with development proxy

### 🚧 To Be Completed (in follow-up PRs)
1. Custom hooks (useApi, useProfiles, useSkills, useJobOffer)
2. Reusable component library (Button, Card, Modal, etc.)
3. Feature-specific components for each workflow step
4. Form handling with React Hook Form and Zod
5. Testing with Vitest and React Testing Library
6. Go backend CORS and SPA routing updates
7. Dockerfile and CI/CD updates
8. Performance optimizations

## Testing

### Development
```bash
cd web
npm install
npm run dev
```

The app will run on `http://localhost:5173` with API requests proxied to `http://localhost:8080`.

### Production Build
```bash
cd web
npm run build
```

Builds to `web/dist/` directory.

### Linting
```bash
npm run lint
npm run format:check
npm run type-check
```

## Backend Integration

The React app expects the Go backend to be running on `http://localhost:8080` during development (via proxy). For production, the backend needs to:

1. Serve static files from `web/dist/`
2. Add CORS middleware
3. Configure SPA routing (serve index.html for all non-API routes)

These changes will be included in a follow-up commit.

## Breaking Changes

None. This PR only adds new files and modifies configuration. The existing vanilla TypeScript frontend in `web/static/` remains untouched and can still be used.

## Migration Path

1. Merge this PR to get the React frontend structure
2. Run `npm install` in the `web/` directory
3. Start development with `npm run dev`
4. Gradually implement components and features
5. Once complete, update the Go backend to serve the React app in production

## Review Checklist

- [ ] Code follows React best practices
- [ ] TypeScript types are comprehensive and accurate
- [ ] API layer handles errors appropriately
- [ ] State management is clean and maintainable
- [ ] Configuration files are correct
- [ ] Build process works
- [ ] Development proxy works
- [ ] No security vulnerabilities introduced

## Dependencies

### Production
- react 18.3.1
- react-dom 18.3.1
- react-router-dom 6.28.0
- zustand 4.5.5
- axios 1.7.7

### Development
- vite 5.4.8
- tailwindcss 3.4.14
- typescript 5.6.3
- eslint 9.14.0
- prettier 3.3.3
- vitest 2.1.3
- And more (see package.json)

## Notes

This is the first commit in a series to migrate the frontend to React. It establishes the foundation and structure. Subsequent commits will implement the actual functionality.

## Links

- **Branch**: https://github.com/SimonFremont-dev/traverser-la-rue/tree/feat/react-frontend
- **PR**: https://github.com/SimonFremont-dev/traverser-la-rue/compare/main...feat/react-frontend
- **Feature Spec**: docs/features/react-frontend-spec.md
- **Project Spec**: docs/project-spec.md
