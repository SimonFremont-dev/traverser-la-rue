# traverser-la-rue — Project Specification

Generated from existing project setup. This file serves as the single source of truth for project conventions and git workflow settings.

## Project Metadata
- **Name**: traverser-la-rue
- **Module Path**: github.com/SimonFremont-dev/traverser-la-rue
- **Container Image**: ghcr.io/SimonFremont-dev/traverser-la-rue
- **Description**: CV Builder - Job Offer Processor & Resume Generator

## Technology Stack
### Backend
- **Language**: Go (Golang) 1.21+
- **Framework**: gorilla/mux
- **Database**: SQLite (personal data), PostgreSQL (shared skills data)

### Frontend (Current)
- **Language**: TypeScript (vanilla)
- **Build**: tsc
- **Static**: web/static/

### Frontend (Target - React Upgrade)
- **Framework**: React 18+
- **Language**: TypeScript
- **Build**: Vite
- **Styling**: Tailwind CSS
- **State**: Zustand
- **Routing**: React Router v6
- **HTTP**: Axios
- **Forms**: React Hook Form + Zod
- **Testing**: Vitest + React Testing Library + MSW

## Project Structure
```
traverser-la-rue/
├── cmd/traverser-la-rue/
│   └── main.go
├── internal/
│   ├── api/handlers.go
│   ├── config/config.go
│   ├── keyword/extractor.go
│   ├── models/models.go
│   ├── repository/
│   │   ├── sqlite_repository.go
│   │   └── sql_repository.go
│   └── service/service.go
├── web/
│   ├── src/                    # React source (new)
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── static/                 # Legacy static files
├── migrations/
├── docs/
│   ├── project-spec.md        # This file
│   └── features/
└── docker-compose.yml
```

## Database Configuration
### SQLite (Personal Data)
- **Purpose**: User profiles, skills, experience, education, resumes
- **Config**: SQLITE_PATH (default: ./data/personal.db)

### PostgreSQL (Shared Data)
- **Purpose**: Standardized skills (ESCO, O*NET), sources, types
- **Config**: SQL_DSN

## Git Workflow Settings
- **Git Enabled**: yes
- **Main Branch**: main
- **Features Create Branches**: yes
- **PR Review Required**: yes
- **Branch Naming**: feat/*, fix/*, refactor/*, docs/*, chore/*
- **PR Target**: main
- **PR Draft**: yes

## API Contract
Base URL: /api

### Endpoints
- GET /api/profiles - List profiles
- POST /api/profiles - Create profile
- GET /api/profiles/{id} - Get profile
- PUT /api/profiles/{id} - Update profile
- GET /api/profiles/{id}/skills - List profile skills
- POST /api/profiles/{id}/skills - Add skill to profile
- POST /api/extract-keywords - Extract keywords
- POST /api/match - Match profile to keywords
- POST /api/resume/generate - Generate resume
- GET /api/skills - Get all skills
- GET /api/fetch-url?url={url} - Fetch URL content
- GET /api/health - Health check

## Frontend Workflow
4-step process:
1. Load Job Offer (URL, file, or paste)
2. View Extracted Keywords
3. Match Skills (database + profile)
4. Generate Resume (preview, download, copy)

## Conventions
- Clean Architecture
- Clean Code
- TDD
- Git Conventions (Conventional Commits)

## Notes
Project scaffolded from Tools library. React upgrade will replace vanilla TS frontend.
