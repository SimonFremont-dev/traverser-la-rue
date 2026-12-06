# Clean Architecture Rules

These rules define the architecture conventions that all code in this project must follow.
Language-specific package layouts are defined in `.rules/<language>-conventions.md`.

## The Dependency Rule

**Source code dependencies MUST point inward, never outward.** Inner layers MUST NOT know
anything about outer layers.

This is the **most important rule** in clean architecture. Violations will be flagged
during code reviews.

## Layers (Inner → Outer)

### 1. Domain / Entities
- Contains business rules and types that change **only** for business reasons
- MUST NOT contain any framework code, I/O operations, or external dependencies
- Pure business logic only
- Changes rarely

### 2. Use Cases / Application
- Orchestrates domain entities to fulfill business operations
- Defines **ports** (interfaces) that it needs
- Coordinates multiple entities to achieve use case goals
- Contains application-specific business rules
- Still framework-agnostic

### 3. Interface Adapters
- **Controllers/Handlers**: Receive input from outer world, convert to use case format
- **Presenters**: Convert use case output to outer world format
- **Gateways**: Convert between use case data formats and database/External API formats
- Acts as a **translation layer** between use cases and the outer world

### 4. Frameworks & Drivers
- Web framework (HTTP handlers, routing)
- Database (repositories, ORM)
- Message queues
- External APIs
- `main.go` or composition root (wires concrete implementations)
- Contains all the **details** that the inner layers don't need to know about

## Ports and Adapters Pattern

### Ports (Interfaces)
- Defined **by the use case layer** (inner layer)
- Represent **what the use case needs** (not how it's implemented)
- Owned by the use case that defines them
- Example: `UserRepository` interface defined in `internal/usecase/`

### Adapters (Implementations)
- Implement the ports/interfaces
- Live in **outer layers** (interface adapters or frameworks)
- Example: `PostgresUserRepository` implementing `UserRepository` in `internal/adapter/db/`

### Dependency Injection
- Dependencies MUST be injected via **constructors**
- NO global variables
- NO service locators
- NO `init()` functions with side effects
- The `main.go` (composition root) wires concrete implementations to interfaces

## Practical Rules

### Separation of Concerns
- Business logic changes rarely; framework/DB changes often
- Keep them **separable** so swapping a driver or framework touches only the outer layer
- Example: Switching from PostgreSQL to MySQL should only affect the outer layer

### I/O at the Edges
- Use cases MUST return values/errors, NOT perform I/O directly
- Adapters DO the HTTP/DB/queue work
- Inner layers should be **completely testable without any external dependencies**

### Testing Strategy
- Domain and use cases: **pure unit tests** (no mocks needed for business logic)
- Adapters: **integration tests** against real infrastructure
- Use `make docker-up` to spin up test databases and services

### ADRs for Deviations
- If you need to deviate from these rules, document it in `docs/adr/`
- Explain why the deviation is necessary and what the trade-offs are

## Violations to Catch in Review

❌ Inner layer imports outer layer  
❌ Domain layer knows about HTTP, databases, or external APIs  
❌ Use case directly instantiates concrete implementations  
❌ Business logic in controllers or handlers  
❌ Global state used for dependency injection   
❌ Service locator pattern used   

## Enforcement

These rules are **always-on** and must be followed in all code. They will be
checked during:
- Code reviews
- Pair programming sessions
- Pull request discussions

See `.rules/pre-commit.md` for automated checks that may be added.
