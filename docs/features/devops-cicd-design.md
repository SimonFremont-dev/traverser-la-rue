# Design Document: DevOps and CI/CD Enhancement

## Feature Name
`devops-cicd`

## Overview
This document describes the technical design for enhancing the DevOps infrastructure and CI/CD pipeline for the CV Builder project.

## Design Decisions

### 1. PostgreSQL Service Configuration for CI
**Current State:** The project uses PostgreSQL in docker-compose for local development. CI tests currently do not have database connectivity.
**Design Decision:** Use GitHub Actions service containers to provide PostgreSQL for CI jobs that require database connectivity.
**Implementation:** Add PostgreSQL service container to test job with postgres:16 image, health checks, and connection string.

### 2. Security Scanning Configuration
**Current State:** Gitleaks action, govulncheck, and npm audit already configured.
**Design Decision:** Enhance with separate steps for better debugging and error reporting.
**Implementation:** Split security job into gitleaks, govulncheck, and npm audit steps.

### 3. Build Optimization Strategy
**Current State:** No caching configured. Each job runs make setup.
**Design Decision:** Implement GitHub Actions cache for Go modules and npm dependencies.
**Cache Configuration:** Cache ~/go/pkg/mod and go.sum based on go.sum hash; cache web/node_modules based on package-lock.json hash.

### 4. Dockerfile Optimization
**Optimizations:** Add -ldflags="-s -w" to strip debug symbols, use curl instead of wget, combine RUN commands, create directories in single RUN command.
**Expected Size:** ~80-90MB (down from ~100MB+).

### 5. Health Checks Configuration
**Dockerfile:** Use curl for health checks. **docker-compose.yml:** Add healthcheck to app service with same configuration.
**Rationale:** Consistent health check configuration across Docker and docker-compose.

### 6. Monitoring Configuration
**For This Feature:** Verify /api/health endpoint works and health checks are configured.

## Configuration Files Changes
### Modified Files
1. .github/workflows/ci.yml - Add PostgreSQL service, caching, parallel jobs
2. Dockerfile - Optimize build, use curl instead of wget
3. docker-compose.yml - Add healthcheck to app service
### New Files
1. .gitleaks.toml - Custom gitleaks configuration
2. docs/features/devops-cicd-design.md - This document
3. docs/features/devops-cicd-plan.md - Implementation plan
