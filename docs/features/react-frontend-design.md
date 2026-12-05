# Technical Design: React Frontend Upgrade

**Feature**: react-frontend  
**Status**: Design Phase  
**Date**: $(date)  
**Input**: [docs/features/react-frontend-spec.md](react-frontend-spec.md)  
**Context**: [docs/project-spec.md](../project-spec.md)

---

## Overview

This document describes the technical design for upgrading the CV Builder frontend from vanilla TypeScript to React 18+ with TypeScript. The design follows the clean architecture principles and conventions established in the project specification.

## Architecture

### Clean Architecture Layers

The React frontend follows a layered architecture with clear separation of concerns:

```
Presentation Layer (Components/Pages)
├── common/ (reusable UI components)
├── JobOffer/ (Step 1 components)
├── Keywords/ (Step 2 components)
├── Skills/ (Step 3 components)
├── Resume/ (Step 4 components)
├── Layout/ (layout components)
└── Profile/ (profile components)

Application Layer (Hooks/State)
├── hooks/ (custom hooks)
└── stores/ (Zustand stores)

Domain Layer (Types/Utils)
├── types/ (TypeScript definitions)
└── utils/ (validators, helpers)

Infrastructure Layer (Services)
└── services/ (API layer)
```

### Project Structure

```
web/src/
├── components/
│   ├── common/ (Button, Card, Modal, Loader, Tag, Input, Select, Textarea, ErrorMessage, Toast)
│   ├── JobOffer/ (JobOfferLoader, UrlFetcher)
│   ├── Keywords/ (KeywordDisplay, KeywordList)
│   ├── Skills/ (SkillMatcher, SkillCard, SkillGrid, SkillAdder)
│   ├── Resume/ (ResumePreview, ResumeActions)
│   ├── Layout/ (Header, Footer, Navigation, Layout)
│   └── Profile/ (ProfileSelector, ProfileCreator)
├── hooks/ (useApi, useProfiles, useSkills, useJobOffer, useLoading)
├── services/ (api.ts, types.ts)
├── stores/ (useAppStore.ts, index.ts)
├── types/ (index.ts)
├── utils/ (helpers.ts, validators.ts)
├── pages/ (Step1_LoadJobOffer, Step2_Keywords, Step3_SkillMatching, Step4_Resume)
├── App.tsx
├── main.tsx
└── index.css
```

### Data Flow

User Interaction → React Components → Custom Hooks → Zustand Stores → API Service → Go Backend → Databases

## Data Model

### TypeScript Type Definitions

All types mirror Go backend models in `web/src/types/index.ts`:

**Core Entities:**
- Profile (id, name, title, summary, created_at, updated_at)
- ProfileSkill (id, profile_id, skill_id, level, experience_years)
- ProfileExperience (id, profile_id, title, company, start_date, end_date, description)
- ProfileEducation (id, profile_id, institution, degree, field, start_date, end_date)
- Skill (id, name, description, source, skill_type)
- JobOffer (id, text, title, company, location, source, created_at)

**Workflow Types:**
- KeywordExtractionRequest/Response
- MatchRequest/Response (with MatchedSkill)
- ResumeGenerationRequest/Response

### State Management (Zustand)

Main store (`web/src/stores/useAppStore.ts`) manages:
- currentStep (1-4)
- jobOffer state (text, loading, error)
- keywords state
- profiles state (list, selected, loading, error)
- skills state (allSkills, profileSkills, matchedSkills, unmatchedKeywords, loading, error)
- resume state (text, html, loading, error)
- UI state (toasts, modals)

Persistence: Local storage for user preferences and draft data

### API Service Layer

`web/src/services/api.ts` provides:
- Axios instance with baseURL configuration
- Request/response interceptors for error handling
- Domain-organized methods (profiles, keywords, matching, resume, skills, jobOffers, health)
- Automatic error transformation to user-friendly messages

## API Contract with Go Backend

### Base URL
- Development: `/api` (proxied via Vite to `http://localhost:8080`)
- Production: `/api` (served from Go backend)

### Endpoints

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| GET | `/api/profiles` | - | Profile[] |
| POST | `/api/profiles` | Omit<Profile, 'id'> | Profile |
| GET | `/api/profiles/{id}` | - | Profile |
| PUT | `/api/profiles/{id}` | Profile | Profile |
| GET | `/api/profiles/{id}/skills` | - | ProfileSkill[] |
| POST | `/api/profiles/{id}/skills` | Omit<ProfileSkill, 'id'> | ProfileSkill |
| POST | `/api/extract-keywords` | { text: string } | { keywords: string[] } |
| POST | `/api/match` | { profile_id, keywords } | MatchResponse |
| POST | `/api/resume/generate` | ResumeGenerationRequest | ResumeGenerationResponse |
| GET | `/api/skills` | - | Skill[] |
| GET | `/api/fetch-url?url={url}` | - | string |
| GET | `/api/health` | - | { status: string } |

### CORS Configuration (Required)

Go backend needs CORS middleware:
```go
r.Use(handlers.CORS(
    handlers.AllowedOrigins([]string{"http://localhost:5173"}),
    handlers.AllowedMethods([]string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}),
    handlers.AllowedHeaders([]string{"Content-Type", "Authorization"}),
))
```

### SPA Routing (Required for Production)

Go backend must serve `index.html` for all non-API routes:
```go
r.PathPrefix("/").HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    if !strings.HasPrefix(r.URL.Path, "/api") {
        http.ServeFile(w, r, "web/dist/index.html")
    }
})
```

## Component Architecture

### Reusable Components
- Button, Card, Modal, Loader, Tag, Input, Select, Textarea, ErrorMessage, Toast

### Feature-Specific Components
- JobOfferLoader, UrlFetcher (Step 1)
- KeywordDisplay, KeywordList (Step 2)
- SkillMatcher, SkillCard, SkillGrid, SkillAdder (Step 3)
- ResumePreview, ResumeActions (Step 4)

### Pages
- Step1_LoadJobOffer.tsx
- Step2_Keywords.tsx
- Step3_SkillMatching.tsx
- Step4_Resume.tsx

## Custom Hooks

- useApi: Generic API requests with loading/error
- useProfiles: Profile CRUD operations
- useSkills: Skill management and matching
- useJobOffer: Job offer loading and processing
- useLoading: Global loading state

## Routing (React Router v6)

```typescript
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Layout />}>
      <Route index element={<Navigate to="/step1" replace />} />
      <Route path="step1" element={<Step1_LoadJobOffer />} />
      <Route path="step2" element={<Step2_Keywords />} />
      <Route path="step3" element={<Step3_SkillMatching />} />
      <Route path="step4" element={<Step4_Resume />} />
    </Route>
  </Routes>
</BrowserRouter>
```

## Styling (Tailwind CSS)

Configuration in `tailwind.config.js` with custom colors and Inter font.

## Testing Strategy

### Test Structure
```
web/src/
├── hooks/*.test.ts
├── services/*.test.ts
├── stores/*.test.ts
├── utils/*.test.ts
├── components/**/*.test.tsx
└── test/
    ├── setup.ts
    └── msw/
        └── handlers.ts
```

### Tools
- Vitest: Test runner
- React Testing Library: Component testing
- MSW: API mocking
- JSDOM: Environment

### Coverage Goal
- Minimum 80% coverage
- All critical paths tested

## Build & Deployment

### Vite Configuration
- TypeScript support
- React plugin
- Path aliases (@, @components, @hooks, etc.)
- Development proxy to Go backend
- Optimized production build
- Source maps

### Production Build
```bash
cd web
npm run build
```

### Docker Integration
- Copy built frontend files to Docker image
- Configure nginx to serve both API and SPA

### CI/CD Updates
- Install Node.js dependencies
- TypeScript type checking
- ESLint
- Vitest
- Production build

## External Dependencies

### Runtime
- React 18.3.1, React DOM 18.3.1
- React Router DOM 6.28.0
- Zustand 4.5.5
- Axios 1.7.7
- React Hook Form 7.53.0
- Zod 3.23.8

### Development
- Vite 5.4.8
- TypeScript 5.6.3
- Tailwind CSS 3.4.14
- PostCSS 8.4.47, Autoprefixer 10.4.20
- ESLint 9.14.0, Prettier 3.3.3
- Vitest 2.1.3, MSW 2.4.9

## Quality Gates

- TypeScript strict mode
- ESLint with React rules
- Prettier formatting
- 80%+ test coverage
- Production build succeeds
- Bundle size < 500KB gzipped

## Open Questions & Decisions

1. **CSS Framework**: Tailwind CSS (decision made)
2. **State Management**: Zustand centralized (decision made)
3. **Components**: Function components with hooks (decision made)
4. **Error Handling**: Centralized in Axios + per-component (decision made)
5. **Loading States**: Global + per-component (decision made)
6. **SSR**: No (client-side only) (decision made)
7. **Form Validation**: React Hook Form + Zod (decision made)

## Next Steps

This design serves as input for the Task Plan step. Next file: `docs/features/react-frontend-plan.md`

## References

- [Project Specification](../project-spec.md)
- [Feature Specification](react-frontend-spec.md)
- [Clean Architecture Rules](../../.rules/clean-architecture.md)
- [Clean Code Rules](../../.rules/clean-code.md)
- [TDD Rules](../../.rules/tdd.md)
