# Feature: React Frontend Upgrade

## Overview
Upgrade the CV Builder frontend from vanilla TypeScript to modern React 18+ with TypeScript, Tailwind CSS, Zustand state management, and Vite build tool. This will improve code maintainability, developer experience, and enable better UI/UX while maintaining full compatibility with the existing Go backend API.

## Context
- **Project**: traverser-la-rue
- **Language**: TypeScript + React
- **Database**: SQLite (personal data) + PostgreSQL (skills database)
- **Framework**: React 18+ with Vite
- **Git Branch**: feat/react-frontend
- **Type**: feature
- **Base Branch**: main

**References**: See [docs/project-spec.md](../project-spec.md) for global project conventions, language rules, and quality gates that apply to this feature.

## User Stories

- As a **user**, I want a responsive and modern UI so that I can easily use the CV Builder on any device
- As a **user**, I want smooth navigation between workflow steps so that I can efficiently process job offers
- As a **developer**, I want a maintainable codebase so that I can easily add new features and fix bugs
- As a **developer**, I want type safety so that I can prevent runtime errors and have better IDE support
- As a **developer**, I want a consistent component library so that I can reuse UI elements across the application

## Acceptance Criteria

### Functionality
- [ ] All existing features work in React frontend
- [ ] 4-step workflow is preserved (Load Job Offer → Keywords → Skill Matching → Resume)
- [ ] All API endpoints are properly consumed
- [ ] Error handling is comprehensive with user-friendly messages
- [ ] Loading states are implemented for all async operations
- [ ] URL, file upload, and text paste all work for job offer loading
- [ ] Keyword extraction displays results correctly
- [ ] Skill matching works against both database and profile skills
- [ ] Unmatched keywords can be added to profile
- [ ] Resume generation produces correct output
- [ ] Resume can be downloaded and copied to clipboard
- [ ] Profile creation and selection works
- [ ] All existing data is compatible with new frontend

### Code Quality
- [ ] TypeScript strict mode enabled
- [ ] React 18+ best practices followed
- [ ] Proper component separation (common vs feature-specific)
- [ ] Custom hooks for reusable logic
- [ ] Zustand for state management
- [ ] Tailwind CSS for styling
- [ ] Axios for HTTP requests
- [ ] React Router v6 for navigation
- [ ] Clean, maintainable code
- [ ] Comprehensive JSDoc comments
- [ ] Follows clean-code and clean-architecture principles

### User Experience
- [ ] Responsive design (mobile, tablet, desktop)
- [ ] Modern, clean UI matching existing design language
- [ ] Smooth navigation between steps
- [ ] Accessible (WCAG compliant)
- [ ] Fast and performant (Lighthouse score > 90)
- [ ] Consistent styling across all components
- [ ] Clear error messages
- [ ] Visual feedback for loading states
- [ ] Keyboard navigation support

### Testing
- [ ] Unit tests for all custom hooks
- [ ] Unit tests for all utility functions
- [ ] Component tests for all critical components
- [ ] Integration tests for the complete workflow
- [ ] Mock API calls with MSW
- [ ] Test coverage > 80%

### Build & Deployment
- [ ] Vite build produces optimized production bundle
- [ ] Build works in CI/CD pipeline
- [ ] Docker image builds successfully with new frontend
- [ ] Static files are served correctly by Go backend
- [ ] SPA routing works (all paths serve index.html)
- [ ] CORS configured for development

## Technical Requirements

### Libraries & Frameworks
- **Core**: React 18+, TypeScript 5+
- **Build**: Vite 5+
- **Styling**: Tailwind CSS 3+
- **State**: Zustand 4+
- **Routing**: React Router v6
- **HTTP**: Axios
- **Forms**: React Hook Form + Zod
- **Testing**: Vitest, React Testing Library, MSW
- **Lint/Format**: ESLint, Prettier

### Development Dependencies
- @types/react, @types/react-dom
- @types/react-router-dom
- @vitejs/plugin-react
- eslint-plugin-react, eslint-plugin-react-hooks
- tailwindcss, postcss, autoprefixer
- vitest, jsdom, @testing-library/react, @testing-library/jest-dom
- msw, @mswjs/data

### Project Structure (New)
```
web/
├── src/
│   ├── components/
│   │   ├── common/              # Reusable UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Loader.tsx
│   │   │   ├── Tag.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Textarea.tsx
│   │   │   ├── ErrorMessage.tsx
│   │   │   └── Toast.tsx
│   │   ├── JobOffer/            # Step 1 components
│   │   │   ├── JobOfferLoader.tsx
│   │   │   └── UrlFetcher.tsx
│   │   ├── Keywords/            # Step 2 components
│   │   │   ├── KeywordDisplay.tsx
│   │   │   └── KeywordList.tsx
│   │   ├── Skills/              # Step 3 components
│   │   │   ├── SkillMatcher.tsx
│   │   │   ├── SkillCard.tsx
│   │   │   ├── SkillGrid.tsx
│   │   │   └── SkillAdder.tsx
│   │   ├── Resume/              # Step 4 components
│   │   │   ├── ResumePreview.tsx
│   │   │   └── ResumeActions.tsx
│   │   ├── Layout/              # Layout components
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── Navigation.tsx
│   │   │   └── Layout.tsx
│   │   └── Profile/             # Profile components
│   │       ├── ProfileSelector.tsx
│   │       └── ProfileCreator.tsx
│   ├── hooks/                   # Custom hooks
│   │   ├── useApi.ts
│   │   ├── useProfiles.ts
│   │   ├── useSkills.ts
│   │   ├── useJobOffer.ts
│   │   └── useLoading.ts
│   ├── services/                # API service layer
│   │   ├── api.ts              # Axios instance and API calls
│   │   └── types.ts            # API response types
│   ├── stores/                  # Zustand stores
│   │   └── useAppStore.ts      # Main application store
│   ├── types/                   # TypeScript types
│   │   └── index.ts            # All shared types
│   ├── utils/                   # Utility functions
│   │   ├── helpers.ts
│   │   └── validators.ts
│   ├── pages/                   # Page components
│   │   ├── Step1_LoadJobOffer.tsx
│   │   ├── Step2_Keywords.tsx
│   │   ├── Step3_SkillMatching.tsx
│   │   └── Step4_Resume.tsx
│   ├── App.tsx                  # Main app with routes
│   └── main.tsx                 # React entry point
├── index.html                   # HTML entry point
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── README.md
```

### API Service Layer
Centralized API client using Axios with:
- Base URL configuration
- Request/response interceptors
- Error handling
- Type-safe endpoints
- Automatic serialization/deserialization

### State Management (Zustand)
Global state for:
- Current job offer text
- Extracted keywords
- Profiles list
- Selected profile
- Profile skills
- Database skills
- Current workflow step
- Loading states
- Error messages
- Toast notifications

With persistence for user preferences.

### Type Definitions
TypeScript types matching all Go backend models:
- Profile, ProfileSkill, ProfileExperience, ProfileEducation
- Skill, Source, Type
- JobOffer
- KeywordExtractionRequest/Response
- MatchRequest/Response
- ResumeGenerationRequest/Response
- SkillUpdate

## Data Requirements
No new database tables required. All data will be:
- Fetched from existing Go backend API
- Stored in frontend state (Zustand)
- Persisted in browser storage for user preferences

## Dependencies
- Existing Go backend API (no changes required for basic functionality)
- Node.js 18+ for frontend development
- npm for package management

### Backend Changes (Minimal)
- Add CORS middleware for development
- Update SPA routing to serve index.html for all non-API routes
- Ensure API endpoints accept CORS headers

## Security
- All API calls go through the existing Go backend
- No direct database access from frontend
- CORS restricted to trusted origins
- No authentication required for local development
- Future: Add auth middleware when needed

## Performance
- Expected load: Single-user application
- Latency requirements: API calls should complete within 2 seconds
- Bundle size: < 500KB gzipped
- Lighthouse score: > 90 for performance, accessibility, best practices

## Error Handling
### API Errors
- Network errors: Show user-friendly message, allow retry
- 400 Bad Request: Show validation errors from backend
- 404 Not Found: Show appropriate not found message
- 500 Internal Server Error: Show generic error, log details

### Frontend Errors
- React error boundaries for component errors
- Try/catch for async operations
- Graceful degradation for missing features

### Error Messages
- Clear, actionable messages
- Technical details hidden by default, shown on request
- Automatic dismissal after 5 seconds (configurable)

## Testing Strategy

### Unit Tests
- All custom hooks
- All utility functions
- All type guards and validators

### Component Tests
- Render tests for all components
- Interaction tests for user flows
- Prop validation tests
- Snapshot tests for critical UI

### Integration Tests
- Complete workflow from job offer to resume
- API integration tests with MSW
- State management tests
- Navigation tests

### Mocking
- MSW for API endpoint mocking
- Mock data for consistent tests
- Test scenarios: success, error, loading, empty states

## Git Information
- **Branch**: feat/react-frontend
- **Base branch**: main
- **PR target**: main
- **Previous branch**: chore/testing-quality (saved to .vibe/feature-branches/react-frontend.branch)
- **PR will be created as draft**: yes

## Implementation Notes

### Migration Strategy
1. Create new React frontend in web/src/
2. Keep existing vanilla TS in web/static/ for fallback
3. Update Go backend to serve React app
4. Test both frontends independently
5. Once React frontend is complete and tested, remove legacy files

### Backward Compatibility
- Existing API endpoints remain unchanged
- Existing data format remains unchanged
- Go backend serves both old and new frontend during transition

### Code Organization
- Follow feature-based folder structure
- Keep components small and focused
- Use TypeScript interfaces for all props
- Document all public APIs with JSDoc
- Follow React best practices

### Quality Gates
- ESLint with react/recommended and react-hooks rules
- Prettier for code formatting
- TypeScript strict mode
- Vitest for testing
- Minimum 80% test coverage

## Future Enhancements (Out of Scope)
- Authentication/Authorization
- Real-time updates with WebSockets
- Drag-and-drop resume builder
- PDF export for resumes
- Multi-language support
- Dark mode
- Analytics and usage tracking
