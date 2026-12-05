# Task Plan: React Frontend Upgrade

**Feature**: react-frontend  
**Status**: Planning Phase  
**Date**: $(date)  
**Input**: [docs/features/react-frontend-design.md](react-frontend-design.md)  
**Context**: [docs/project-spec.md](../project-spec.md)  
**Previous Step**: [Technical Design](react-frontend-design.md)

---

## Overview

This document breaks down the React frontend upgrade into implementable tasks following **TDD principles** and **clean architecture** conventions. Tasks are organized by layer and priority, with dependencies clearly identified.

## Execution Order

Tasks must be completed in the order specified below, with TDD (Red-Green-Refactor) applied to each implementable unit:

1. **Infrastructure** (Prerequisites)
2. **Domain** (Types and Utilities)
3. **Infrastructure** (API Layer)
4. **Application** (State and Hooks)
5. **Presentation** (Components and Pages)
6. **Integration** (Routing and App)
7. **Backend Integration** (Go backend updates)
8. **Quality** (Testing, Linting, Build)
9. **Documentation** (Final updates)

## Phase 1: Infrastructure Setup (Priority: HIGH)

### Task 1.1: Verify Existing Infrastructure ✅ (Already Complete)
- [ ] Verify `web/package.json` has all required dependencies
- [ ] Verify `web/vite.config.ts` has proxy and path aliases
- [ ] Verify `web/tailwind.config.js` has custom theme
- [ ] Verify `web/postcss.config.js` is configured
- [ ] Verify `web/tsconfig.json` has strict mode
- [ ] Verify `.eslintrc.cjs` has React rules
- [ ] Verify `.prettierrc` has formatting rules
- **Status**: Existing files checked
- **Dependencies**: None
- **Type**: sequential
- **TDD**: N/A (configuration)

### Task 1.2: Verify Existing Source Structure ✅ (Partially Complete)
- [ ] Verify `web/src/main.tsx` exists with React entry point
- [ ] Verify `web/src/App.tsx` exists with basic structure
- [ ] Verify `web/src/index.css` has Tailwind directives
- [ ] Verify `web/src/index.html` has proper meta tags
- **Status**: Files exist, need review
- **Dependencies**: Task 1.1
- **Type**: sequential
- **TDD**: N/A

## Phase 2: Domain Layer (Priority: HIGH)

### Task 2.1: Create TypeScript Type Definitions
**File**: `web/src/types/index.ts`
- [ ] Define Profile interface
- [ ] Define ProfileSkill interface
- [ ] Define ProfileExperience interface
- [ ] Define ProfileEducation interface
- [ ] Define Skill interface
- [ ] Define JobOffer interface
- [ ] Define KeywordExtractionRequest/Response
- [ ] Define MatchRequest/Response with MatchedSkill
- [ ] Define ResumeGenerationRequest/Response
- [ ] Define AppState interface for Zustand
- [ ] Export all types
- **Priority**: HIGH
- **Dependencies**: Task 1.1
- **Type**: sequential
- **TDD**: Yes - Write type tests first
- **Acceptance**: All types match Go backend models exactly
- **Estimated**: 2-4 hours

### Task 2.2: Create Utility Functions
**File**: `web/src/utils/helpers.ts`
- [ ] Create date formatting utilities
- [ ] Create string manipulation utilities
- [ ] Create array utilities (dedupe, sort, etc.)
- [ ] Create level/confidence display formatters
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: sequential
- **TDD**: Yes
- **Acceptance**: All functions have unit tests, 100% coverage
- **Estimated**: 2-3 hours

### Task 2.3: Create Validators
**File**: `web/src/utils/validators.ts`
- [ ] Create Zod schemas for Profile
- [ ] Create Zod schemas for ProfileSkill
- [ ] Create Zod schemas for JobOffer
- [ ] Create Zod schemas for API requests
- [ ] Create form validation utilities
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: sequential
- **TDD**: Yes
- **Acceptance**: All schemas validated with test data
- **Estimated**: 3-5 hours

## Phase 3: Infrastructure Layer (Priority: HIGH)

### Task 3.1: Create API Service with Interceptors
**File**: `web/src/services/api.ts`
- [ ] Create Axios instance with baseURL
- [ ] Configure request interceptor (logging, auth)
- [ ] Configure response interceptor (error handling)
- [ ] Create error transformation function
- [ ] Export configured api instance
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: sequential
- **TDD**: Yes - Test interceptors and error handling
- **Acceptance**: All error cases handled, tests pass
- **Estimated**: 4-6 hours

### Task 3.2: Create API Service Methods
**File**: `web/src/services/api.ts` (continue)
- [ ] Create profiles namespace (list, create, get, update)
- [ ] Create skills namespace (list profile skills, add skill)
- [ ] Create keywords namespace (extract)
- [ ] Create matching namespace (match)
- [ ] Create resume namespace (generate)
- [ ] Create jobOffers namespace (fetchURL)
- [ ] Create health namespace (check)
- **Priority**: HIGH
- **Dependencies**: Task 3.1
- **Type**: sequential
- **TDD**: Yes - Mock API calls with MSW
- **Acceptance**: All endpoints called correctly, tests pass
- **Estimated**: 5-8 hours

### Task 3.3: Create API Type Definitions
**File**: `web/src/services/types.ts`
- [ ] Define request types for all endpoints
- [ ] Define response types for all endpoints
- [ ] Define error types
- [ ] Export all types
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1, Task 3.1
- **Type**: sequential
- **TDD**: N/A (type definitions)
- **Estimated**: 2-3 hours

## Phase 4: Application Layer (Priority: HIGH)

### Task 4.1: Create Zustand Store
**File**: `web/src/stores/useAppStore.ts`
- [ ] Define AppState interface
- [ ] Define AppActions interface
- [ ] Create useAppStore with initial state
- [ ] Implement all actions (nextStep, prevStep, goToStep, etc.)
- [ ] Configure persistence for user preferences
- [ ] Create store index exports
- **Priority**: HIGH
- **Dependencies**: Task 2.1, Task 3.2
- **Type**: sequential
- **TDD**: Yes - Test store actions and selectors
- **Acceptance**: All state mutations work, tests pass
- **Estimated**: 6-8 hours

### Task 4.2: Create useApi Custom Hook
**File**: `web/src/hooks/useApi.ts`
- [ ] Create useApi hook with generic request function
- [ ] Handle loading state
- [ ] Handle error state
- [ ] Handle success state
- [ ] Return tuple: [data, loading, error, requestFn]
- **Priority**: HIGH
- **Dependencies**: Task 3.2
- **Type**: sequential
- **TDD**: Yes - Test hook with different scenarios
- **Acceptance**: All states managed correctly, tests pass
- **Estimated**: 3-5 hours

### Task 4.3: Create useProfiles Custom Hook
**File**: `web/src/hooks/useProfiles.ts`
- [ ] Implement loadProfiles
- [ ] Implement createProfile
- [ ] Implement updateProfile
- [ ] Implement selectProfile
- [ ] Handle loading and error states
- **Priority**: HIGH
- **Dependencies**: Task 4.1, Task 4.2
- **Type**: sequential
- **TDD**: Yes - Test all CRUD operations
- **Acceptance**: All profile operations work, tests pass
- **Estimated**: 4-6 hours

### Task 4.4: Create useSkills Custom Hook
**File**: `web/src/hooks/useSkills.ts`
- [ ] Implement loadAllSkills
- [ ] Implement loadProfileSkills
- [ ] Implement matchSkills
- [ ] Implement addSkillToProfile
- [ ] Handle loading and error states
- **Priority**: HIGH
- **Dependencies**: Task 4.1, Task 4.2
- **Type**: sequential
- **TDD**: Yes - Test skill operations
- **Acceptance**: All skill operations work, tests pass
- **Estimated**: 5-7 hours

### Task 4.5: Create useJobOffer Custom Hook
**File**: `web/src/hooks/useJobOffer.ts`
- [ ] Implement loadJobOffer
- [ ] Implement extractKeywords
- [ ] Implement fetchFromURL
- [ ] Handle loading and error states
- **Priority**: HIGH
- **Dependencies**: Task 4.1, Task 4.2
- **Type**: sequential
- **TDD**: Yes - Test job offer operations
- **Acceptance**: All job offer operations work, tests pass
- **Estimated**: 4-6 hours

### Task 4.6: Create useLoading Custom Hook
**File**: `web/src/hooks/useLoading.ts`
- [ ] Create hook for global loading state
- [ ] Handle multiple concurrent operations
- [ ] Provide loading indicators
- **Priority**: MEDIUM
- **Dependencies**: Task 4.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 2-3 hours

## Phase 5: Presentation Layer (Priority: MEDIUM)

### Task 5.1: Create Reusable UI Components (Parallel Batch 1)
**Files**: `web/src/components/common/*`

#### Task 5.1a: Button Component
**File**: `web/src/components/common/Button.tsx`
- [ ] Create Button with variants (primary, secondary, outline)
- [ ] Create sizes (sm, md, lg)
- [ ] Handle disabled state
- [ ] Handle loading state
- [ ] Add proper TypeScript props
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: parallel (with other common components)
- **TDD**: Yes - Test rendering, clicks, disabled
- **Estimated**: 2-3 hours

#### Task 5.1b: Card Component
**File**: `web/src/components/common/Card.tsx`
- [ ] Create Card with header, body, footer
- [ ] Support custom className
- [ ] Handle hover and active states
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 2-3 hours

#### Task 5.1c: Modal Component
**File**: `web/src/components/common/Modal.tsx`
- [ ] Create Modal with backdrop
- [ ] Handle open/close state
- [ ] Support custom content
- [ ] Handle escape key and backdrop click
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

#### Task 5.1d: Loader Component
**File**: `web/src/components/common/Loader.tsx`
- [ ] Create spinner component
- [ ] Support sizes
- [ ] Support custom message
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 1-2 hours

#### Task 5.1e: Tag Component
**File**: `web/src/components/common/Tag.tsx`
- [ ] Create tag with label
- [ ] Support colors (primary, secondary, success, error)
- [ ] Support removable tags
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 2-3 hours

#### Task 5.1f: Input Component
**File**: `web/src/components/common/Input.tsx`
- [ ] Create text input with label
- [ ] Support types (text, textarea, etc.)
- [ ] Handle error state
- [ ] Forward ref
- **Priority**: HIGH
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

#### Task 5.1g: Select Component
**File**: `web/src/components/common/Select.tsx`
- [ ] Create dropdown select
- [ ] Support options
- [ ] Handle error state
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

#### Task 5.1h: Textarea Component
**File**: `web/src/components/common/Textarea.tsx`
- [ ] Create textarea with label
- [ ] Support rows
- [ ] Handle error state
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 2-3 hours

#### Task 5.1i: ErrorMessage Component
**File**: `web/src/components/common/ErrorMessage.tsx`
- [ ] Create error message display
- [ ] Support custom className
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 1-2 hours

#### Task 5.1j: Toast Component
**File**: `web/src/components/common/Toast.tsx`
- [ ] Create toast notification
- [ ] Support types (success, error, info, warning)
- [ ] Handle auto-dismiss
- [ ] Handle manual dismiss
- **Priority**: MEDIUM
- **Dependencies**: Task 4.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

### Task 5.2: Create Layout Components (Parallel Batch 2)
**Files**: `web/src/components/Layout/*`

#### Task 5.2a: Header Component
**File**: `web/src/components/Layout/Header.tsx`
- [ ] Create app header
- [ ] Include branding
- [ ] Include navigation links
- **Priority**: MEDIUM
- **Dependencies**: Task 5.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 2-3 hours

#### Task 5.2b: Footer Component
**File**: `web/src/components/Layout/Footer.tsx`
- [ ] Create app footer
- [ ] Include copyright and links
- **Priority**: LOW
- **Dependencies**: Task 5.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 1-2 hours

#### Task 5.2c: Navigation Component
**File**: `web/src/components/Layout/Navigation.tsx`
- [ ] Create step navigation
- [ ] Show current step
- [ ] Handle step changes
- **Priority**: HIGH
- **Dependencies**: Task 4.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

#### Task 5.2d: Layout Component
**File**: `web/src/components/Layout/Layout.tsx`
- [ ] Create main layout wrapper
- [ ] Include Header, Navigation, Footer
- [ ] Handle responsive design
- **Priority**: HIGH
- **Dependencies**: Task 5.2a, Task 5.2b, Task 5.2c
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 2-3 hours

### Task 5.3: Create Profile Components (Parallel Batch 3)
**Files**: `web/src/components/Profile/*`

#### Task 5.3a: ProfileSelector Component
**File**: `web/src/components/Profile/ProfileSelector.tsx`
- [ ] Display list of profiles
- [ ] Handle profile selection
- [ ] Show selected profile
- **Priority**: HIGH
- **Dependencies**: Task 4.3
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-5 hours

#### Task 5.3b: ProfileCreator Component
**File**: `web/src/components/Profile/ProfileCreator.tsx`
- [ ] Create profile form
- [ ] Handle form submission
- [ ] Validate inputs
- [ ] Show success/error messages
- **Priority**: HIGH
- **Dependencies**: Task 4.3, Task 2.3
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 5.4: Create Job Offer Components (Parallel Batch 4)
**Files**: `web/src/components/JobOffer/*`

#### Task 5.4a: JobOfferLoader Component
**File**: `web/src/components/JobOffer/JobOfferLoader.tsx`
- [ ] Create text area for job offer input
- [ ] Handle URL, file, and paste inputs
- [ ] Validate job offer text
- [ ] Show character count
- **Priority**: HIGH
- **Dependencies**: Task 4.5
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 4-6 hours

#### Task 5.4b: UrlFetcher Component
**File**: `web/src/components/JobOffer/UrlFetcher.tsx`
- [ ] Create URL input
- [ ] Handle URL fetch
- [ ] Show loading state
- [ ] Show error messages
- **Priority**: HIGH
- **Dependencies**: Task 4.5
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-5 hours

### Task 5.5: Create Keywords Components (Parallel Batch 5)
**Files**: `web/src/components/Keywords/*`

#### Task 5.5a: KeywordDisplay Component
**File**: `web/src/components/Keywords/KeywordDisplay.tsx`
- [ ] Display extracted keywords
- [ ] Show keyword count
- [ ] Handle empty state
- **Priority**: MEDIUM
- **Dependencies**: Task 4.5
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 2-3 hours

#### Task 5.5b: KeywordList Component
**File**: `web/src/components/Keywords/KeywordList.tsx`
- [ ] Display keywords as tags
- [ ] Support keyword removal
- [ ] Support keyword editing
- **Priority**: MEDIUM
- **Dependencies**: Task 4.5, Task 5.1e
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

### Task 5.6: Create Skills Components (Parallel Batch 6)
**Files**: `web/src/components/Skills/*`

#### Task 5.6a: SkillMatcher Component
**File**: `web/src/components/Skills/SkillMatcher.tsx`
- [ ] Handle skill matching logic
- [ ] Display match results
- [ ] Show match score
- **Priority**: HIGH
- **Dependencies**: Task 4.4
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 5-7 hours

#### Task 5.6b: SkillCard Component
**File**: `web/src/components/Skills/SkillCard.tsx`
- [ ] Display skill information
- [ ] Show skill level
- [ ] Show match type and confidence
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

#### Task 5.6c: SkillGrid Component
**File**: `web/src/components/Skills/SkillGrid.tsx`
- [ ] Display skills in grid
- [ ] Handle filtering
- [ ] Handle sorting
- **Priority**: MEDIUM
- **Dependencies**: Task 5.6b
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-5 hours

#### Task 5.6d: SkillAdder Component
**File**: `web/src/components/Skills/SkillAdder.tsx`
- [ ] Display unmatched keywords
- [ ] Allow adding to profile
- [ ] Handle skill selection
- **Priority**: HIGH
- **Dependencies**: Task 4.4
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 5.7: Create Resume Components (Parallel Batch 7)
**Files**: `web/src/components/Resume/*`

#### Task 5.7a: ResumePreview Component
**File**: `web/src/components/Resume/ResumePreview.tsx`
- [ ] Display generated resume
- [ ] Support text and HTML formats
- [ ] Handle rendering
- **Priority**: HIGH
- **Dependencies**: Task 4.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 4-6 hours

#### Task 5.7b: ResumeActions Component
**File**: `web/src/components/Resume/ResumeActions.tsx`
- [ ] Download resume
- [ ] Copy to clipboard
- [ ] Share options
- **Priority**: HIGH
- **Dependencies**: Task 5.7a
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 3-4 hours

## Phase 6: Pages (Priority: HIGH)

### Task 6.1: Create Step 1 Page
**File**: `web/src/pages/Step1_LoadJobOffer.tsx`
- [ ] Integrate JobOfferLoader
- [ ] Integrate UrlFetcher
- [ ] Handle navigation to Step 2
- [ ] Handle errors
- **Priority**: HIGH
- **Dependencies**: Task 5.4
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 3-5 hours

### Task 6.2: Create Step 2 Page
**File**: `web/src/pages/Step2_Keywords.tsx`
- [ ] Display extracted keywords
- [ ] Integrate KeywordDisplay
- [ ] Integrate KeywordList
- [ ] Handle navigation to Step 3
- [ ] Handle back to Step 1
- **Priority**: HIGH
- **Dependencies**: Task 5.5
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 3-5 hours

### Task 6.3: Create Step 3 Page
**File**: `web/src/pages/Step3_SkillMatching.tsx`
- [ ] Integrate SkillMatcher
- [ ] Integrate SkillGrid
- [ ] Integrate SkillAdder
- [ ] Handle navigation to Step 4
- [ ] Handle back to Step 2
- **Priority**: HIGH
- **Dependencies**: Task 5.6
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 6.4: Create Step 4 Page
**File**: `web/src/pages/Step4_Resume.tsx`
- [ ] Integrate ResumePreview
- [ ] Integrate ResumeActions
- [ ] Handle navigation
- [ ] Handle resume generation
- **Priority**: HIGH
- **Dependencies**: Task 5.7
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 3-5 hours

## Phase 7: Routing and App (Priority: HIGH)

### Task 7.1: Update App.tsx with Routes
**File**: `web/src/App.tsx`
- [ ] Configure React Router v6
- [ ] Add all page routes
- [ ] Handle step navigation
- [ ] Add error boundaries
- **Priority**: HIGH
- **Dependencies**: Task 6.1-6.4, Task 5.2d
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 7.2: Update main.tsx
**File**: `web/src/main.tsx`
- [ ] Wrap app with providers
- [ ] Add Zustand Provider
- [ ] Add BrowserRouter
- [ ] Add error handling
- **Priority**: HIGH
- **Dependencies**: Task 4.1, Task 7.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 2-3 hours

## Phase 8: Backend Integration (Priority: HIGH)

### Task 8.1: Update Go Backend CORS
**File**: `internal/api/handlers.go` or new middleware file
- [ ] Add CORS middleware
- [ ] Configure allowed origins
- [ ] Configure allowed methods
- [ ] Configure allowed headers
- **Priority**: HIGH
- **Dependencies**: None (backend task)
- **Type**: sequential
- **TDD**: Yes - Test CORS headers
- **Estimated**: 2-3 hours

### Task 8.2: Update Go Backend SPA Routing
**File**: `internal/api/handlers.go`
- [ ] Update serveIndex handler
- [ ] Serve index.html for all non-API routes
- [ ] Handle static file serving
- **Priority**: HIGH
- **Dependencies**: Task 8.1
- **Type**: sequential
- **TDD**: Yes - Test routing
- **Estimated**: 2-3 hours

### Task 8.3: Update Go Backend Static Files
**File**: Main backend entry point
- [ ] Serve static files from web/dist
- [ ] Configure file server
- [ ] Handle cache headers
- **Priority**: MEDIUM
- **Dependencies**: Task 8.2
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 2-3 hours

## Phase 9: Testing (Priority: MEDIUM)

### Task 9.1: Create MSW Handlers
**File**: `web/src/test/msw/handlers.ts`
- [ ] Mock all API endpoints
- [ ] Create test data factories
- [ ] Handle different scenarios (success, error, empty)
- **Priority**: HIGH
- **Dependencies**: Task 3.2
- **Type**: sequential
- **TDD**: N/A (test setup)
- **Estimated**: 4-6 hours

### Task 9.2: Create Test Setup
**File**: `web/src/test/setup.ts`
- [ ] Configure Vitest
- [ ] Setup MSW
- [ ] Add global test utilities
- **Priority**: HIGH
- **Dependencies**: Task 9.1
- **Type**: sequential
- **TDD**: N/A
- **Estimated**: 2-3 hours

### Task 9.3: Write Unit Tests for Types
**Files**: `web/src/types/*.test.ts`
- [ ] Test type guards
- [ ] Test type validators
- [ ] Test type conversions
- **Priority**: MEDIUM
- **Dependencies**: Task 2.1, Task 9.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 2-3 hours

### Task 9.4: Write Unit Tests for Utilities
**Files**: `web/src/utils/*.test.ts`
- [ ] Test all helper functions
- [ ] Test all validators
- [ ] Achieve 100% coverage
- **Priority**: MEDIUM
- **Dependencies**: Task 2.2, Task 2.3, Task 9.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 3-4 hours

### Task 9.5: Write Unit Tests for API Service
**File**: `web/src/services/api.test.ts`
- [ ] Test all API methods
- [ ] Test interceptors
- [ ] Test error handling
- **Priority**: HIGH
- **Dependencies**: Task 3.2, Task 9.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 9.6: Write Unit Tests for Store
**File**: `web/src/stores/useAppStore.test.ts`
- [ ] Test all actions
- [ ] Test selectors
- [ ] Test persistence
- **Priority**: HIGH
- **Dependencies**: Task 4.1, Task 9.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 4-6 hours

### Task 9.7: Write Unit Tests for Hooks
**Files**: `web/src/hooks/*.test.ts`
- [ ] Test useApi hook
- [ ] Test useProfiles hook
- [ ] Test useSkills hook
- [ ] Test useJobOffer hook
- [ ] Test useLoading hook
- **Priority**: HIGH
- **Dependencies**: Task 4.2-4.6, Task 9.1
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 8-10 hours

### Task 9.8: Write Component Tests
**Files**: `web/src/components/**/*.test.tsx`
- [ ] Test all common components
- [ ] Test all feature-specific components
- [ ] Test all layout components
- [ ] Test all profile components
- [ ] Test all job offer components
- [ ] Test all keywords components
- [ ] Test all skills components
- [ ] Test all resume components
- **Priority**: MEDIUM
- **Dependencies**: Task 5.1-5.7, Task 9.1
- **Type**: parallel (by component group)
- **TDD**: Yes
- **Estimated**: 15-20 hours

### Task 9.9: Write Page Tests
**Files**: `web/src/pages/*.test.tsx`
- [ ] Test Step1 page
- [ ] Test Step2 page
- [ ] Test Step3 page
- [ ] Test Step4 page
- **Priority**: MEDIUM
- **Dependencies**: Task 6.1-6.4, Task 9.1
- **Type**: parallel
- **TDD**: Yes
- **Estimated**: 6-8 hours

### Task 9.10: Write Integration Tests
**Files**: `web/src/test/integration/*`
- [ ] Test complete workflow
- [ ] Test error scenarios
- [ ] Test edge cases
- **Priority**: MEDIUM
- **Dependencies**: All previous tasks
- **Type**: sequential
- **TDD**: Yes
- **Estimated**: 6-8 hours

## Phase 10: Quality Assurance (Priority: MEDIUM)

### Task 10.1: Run TypeScript Type Check
- [ ] Fix all TypeScript errors
- [ ] Ensure strict mode compliance
- **Priority**: HIGH
- **Dependencies**: All coding tasks
- **Type**: sequential
- **Estimated**: 2-4 hours

### Task 10.2: Run ESLint
- [ ] Fix all ESLint warnings
- [ ] Ensure code quality
- **Priority**: HIGH
- **Dependencies**: Task 10.1
- **Type**: sequential
- **Estimated**: 2-3 hours

### Task 10.3: Run Prettier
- [ ] Format all files
- [ ] Ensure consistent style
- **Priority**: MEDIUM
- **Dependencies**: Task 10.2
- **Type**: sequential
- **Estimated**: 1 hour

### Task 10.4: Run Tests
- [ ] Run all unit tests
- [ ] Run all component tests
- [ ] Run all integration tests
- [ ] Achieve 80%+ coverage
- **Priority**: HIGH
- **Dependencies**: Task 9.1-9.10
- **Type**: sequential
- **Estimated**: 2-3 hours

### Task 10.5: Performance Testing
- [ ] Measure bundle size
- [ ] Ensure < 500KB gzipped
- [ ] Optimize if needed
- **Priority**: LOW
- **Dependencies**: Task 10.4
- **Type**: sequential
- **Estimated**: 2-3 hours

### Task 10.6: Accessibility Testing
- [ ] Check WCAG compliance
- [ ] Add ARIA labels
- [ ] Test keyboard navigation
- **Priority**: LOW
- **Dependencies**: Task 10.4
- **Type**: sequential
- **Estimated**: 3-5 hours

## Phase 11: Build and Deployment (Priority: MEDIUM)

### Task 11.1: Test Production Build
- [ ] Run `npm run build`
- [ ] Verify build succeeds
- [ ] Verify output directory
- **Priority**: HIGH
- **Dependencies**: All coding tasks
- **Type**: sequential
- **Estimated**: 1-2 hours

### Task 11.2: Update Dockerfile
**File**: `Dockerfile`
- [ ] Copy frontend files
- [ ] Configure nginx
- [ ] Update entrypoint
- **Priority**: MEDIUM
- **Dependencies**: Task 11.1
- **Type**: sequential
- **Estimated**: 2-3 hours

### Task 11.3: Update docker-compose.yml
**File**: `docker-compose.yml`
- [ ] Add frontend service (dev only)
- [ ] Configure volumes
- [ ] Configure ports
- **Priority**: LOW
- **Dependencies**: Task 11.2
- **Type**: sequential
- **Estimated**: 1-2 hours

### Task 11.4: Update CI/CD Pipeline
**File**: `.github/workflows/ci.yml`
- [ ] Add Node.js setup
- [ ] Add npm install
- [ ] Add type check
- [ ] Add lint
- [ ] Add test
- [ ] Add build
- **Priority**: MEDIUM
- **Dependencies**: Task 11.1
- **Type**: sequential
- **Estimated**: 3-5 hours

## Phase 12: Final Documentation (Priority: LOW)

### Task 12.1: Update Implementation Document
**File**: `docs/features/react-frontend-implementation.md`
- [ ] Document all implemented features
- [ ] Document challenges and solutions
- [ ] Document lessons learned
- **Priority**: LOW
- **Dependencies**: All previous tasks
- **Type**: sequential
- **Estimated**: 2-3 hours

### Task 12.2: Update Verification Document
**File**: `docs/features/react-frontend-verification.md`
- [ ] Document test results
- [ ] Document quality gates passed
- [ ] Document metrics
- **Priority**: LOW
- **Dependencies**: Task 10.1-10.6
- **Type**: sequential
- **Estimated**: 1-2 hours

### Task 12.3: Update PR Document
**File**: `docs/features/react-frontend-pr.md`
- [ ] Update completed features
- [ ] Update test results
- [ ] Update coverage
- [ ] Update build status
- **Priority**: LOW
- **Dependencies**: All previous tasks
- **Type**: sequential
- **Estimated**: 1 hour

---

## Task Dependencies Visualization

```
Phase 1 (Infrastructure)
├── 1.1 Verify Existing Infrastructure ✅
└── 1.2 Verify Existing Source Structure ✅

Phase 2 (Domain)
├── 2.1 TypeScript Type Definitions
├── 2.2 Utility Functions
└── 2.3 Validators

Phase 3 (Infrastructure)
├── 3.1 API Service with Interceptors
├── 3.2 API Service Methods
└── 3.3 API Type Definitions

Phase 4 (Application)
├── 4.1 Zustand Store
├── 4.2 useApi Hook
├── 4.3 useProfiles Hook
├── 4.4 useSkills Hook
├── 4.5 useJobOffer Hook
└── 4.6 useLoading Hook

Phase 5 (Presentation - Parallel Batches)
├── Batch 1: Common Components (5.1a-5.1j)
├── Batch 2: Layout Components (5.2a-5.2d)
├── Batch 3: Profile Components (5.3a-5.3b)
├── Batch 4: Job Offer Components (5.4a-5.4b)
├── Batch 5: Keywords Components (5.5a-5.5b)
├── Batch 6: Skills Components (5.6a-5.6d)
└── Batch 7: Resume Components (5.7a-5.7b)

Phase 6 (Pages)
├── 6.1 Step 1 Page
├── 6.2 Step 2 Page
├── 6.3 Step 3 Page
└── 6.4 Step 4 Page

Phase 7 (Routing)
├── 7.1 App.tsx with Routes
└── 7.2 main.tsx

Phase 8 (Backend)
├── 8.1 CORS Middleware
├── 8.2 SPA Routing
└── 8.3 Static Files

Phase 9 (Testing)
├── 9.1 MSW Handlers
├── 9.2 Test Setup
├── 9.3-9.10 Unit/Component/Integration Tests

Phases 10-12 (QA, Deployment, Documentation)
```

## Parallel Execution Strategy

Tasks can be executed in parallel within the following batches:

### Parallel Batch A: Common Components (5.1a-5.1j)
- All 10 common components can be developed in parallel
- **Team**: 2-3 developers
- **Estimated**: 1-2 weeks

### Parallel Batch B: Feature Components
- Layout Components (5.2a-5.2d)
- Profile Components (5.3a-5.3b)
- Job Offer Components (5.4a-5.4b)
- Keywords Components (5.5a-5.5b)
- Skills Components (5.6a-5.6d)
- Resume Components (5.7a-5.7b)
- **Team**: 2-3 developers per batch
- **Estimated**: 2-3 weeks total

### Parallel Batch C: Testing
- Component tests can be written in parallel with component development
- **Team**: 1-2 test specialists
- **Estimated**: Ongoing

## Critical Path

The longest sequential path (minimum time to complete):

1. Task 2.1: Type Definitions (2-4h)
2. Task 2.3: Validators (3-5h)
3. Task 3.1: API Service with Interceptors (4-6h)
4. Task 3.2: API Service Methods (5-8h)
5. Task 4.1: Zustand Store (6-8h)
6. Task 4.3: useProfiles Hook (4-6h)
7. Task 4.4: useSkills Hook (5-7h)
8. Task 4.5: useJobOffer Hook (4-6h)
9. Task 5.3a: ProfileSelector (3-5h)
10. Task 5.4a: JobOfferLoader (4-6h)
11. Task 6.1: Step 1 Page (3-5h)
12. Task 6.2: Step 2 Page (3-5h)
13. Task 6.3: Step 3 Page (4-6h)
14. Task 6.4: Step 4 Page (3-5h)
15. Task 7.1: App.tsx (4-6h)
16. Task 7.2: main.tsx (2-3h)
17. Task 9.5-9.7: Core Tests (14-20h)
18. Task 10.1-10.4: QA (7-10h)
19. Task 11.1: Production Build (1-2h)

**Total Critical Path**: ~80-110 hours (10-14 work days)

## Resource Estimation

### Single Developer
- **Estimated**: 120-160 hours (15-20 work days)
- **Confidence**: Medium
- **Risk**: High (single point of failure)

### Team of 2 Developers
- **Estimated**: 70-90 hours per developer (9-11 work days)
- **Confidence**: High
- **Risk**: Medium
- **Strategy**: One on frontend, one on backend integration

### Team of 3 Developers
- **Estimated**: 50-60 hours per developer (6-8 work days)
- **Confidence**: High
- **Risk**: Low
- **Strategy**: One on infrastructure, one on components, one on backend

## Quality Gates Checklist

- [ ] All TypeScript types defined and type-checked
- [ ] All utilities tested with 100% coverage
- [ ] All API methods tested with MSW
- [ ] All custom hooks tested
- [ ] All Zustand store actions tested
- [ ] All common components tested
- [ ] All feature-specific components tested
- [ ] All pages tested
- [ ] Integration tests pass
- [ ] ESLint passes with no warnings
- [ ] Prettier formatting applied
- [ ] TypeScript strict mode enabled with no errors
- [ ] Test coverage >= 80%
- [ ] Production build succeeds
- [ ] Bundle size < 500KB gzipped
- [ ] All acceptance criteria from spec met

## Next Steps

This plan serves as input for the **Implementation** step. Next file: `docs/features/react-frontend-implementation.md`

Proceed to step 4: `implement` skill with this plan as input.

## References

- [Feature Specification](react-frontend-spec.md)
- [Technical Design](react-frontend-design.md)
- [Project Specification](../project-spec.md)
- [Clean Architecture Rules](../../.rules/clean-architecture.md)
- [Clean Code Rules](../../.rules/clean-code.md)
- [TDD Rules](../../.rules/tdd.md)
