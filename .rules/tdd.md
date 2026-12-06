# Test-Driven Development (TDD) Rules

These rules define the TDD workflow and testing standards for this project.
They are **always-on** and must be followed for all new code.

## The TDD Cycle (Red → Green → Refactor)

### 1. Red
- Write **one small failing test** for the next behavior
- The test MUST describe a single, specific behavior
- Run the test: `make test` (or language-specific equivalent)
- **Confirm it fails** for the right reason (test is correct, implementation is missing)
- If it passes, the test is wrong or the code already exists

### 2. Green
- Write the **minimum code** to make the test pass
- Don't think ahead, don't write code for future tests
- **Only** implement what's needed to make the current test pass
- Run the test again
- **Confirm it passes**

### 3. Refactor
- Improve the code **while tests are green**
- Improve naming, structure, remove duplication
- Run tests after each refactoring step
- **Never refactor when tests are red**
- If tests go red during refactoring, revert and try a smaller change

**Repeat the cycle** for the next behavior.

## Test Writing Rules

### Test Structure
- **One behavior per test**: Each test verifies exactly one behavior
- **Test names describe behavior**: Use descriptive names
  - ✅ `TestCreateUser_RejectsDuplicateEmail`
  - ✅ `TestCalculateTotal_ReturnsZeroForEmptyCart`
  - ❌ `TestCreateUser` (too vague)
  - ❌ `Test1` (no information)

### Arrange-Act-Assert Pattern
Every test should follow the AAA pattern:

```
// Arrange: Set up the test data and dependencies
user := NewUser("john@example.com")
repo := NewInMemoryUserRepository()

// Act: Execute the code under test
result, err := repo.Create(user)

// Assert: Verify the outcome
assert.NoError(t, err)
assert.Equal(t, user, result)
```

### Test Data
- Keep test data minimal and focused
- Use `testdata/` directory for test fixtures when appropriate
- Don't load real production data in tests
- Keep tests isolated from each other

## Test Types and When to Use Them

### Unit Tests
- **What**: Test individual units (functions, methods) in isolation
- **When**: For domain logic and use cases
- **How**: No external dependencies, pure functions
- **Run**: Fast, can run frequently
- **Example**: Testing business logic, calculations, transformations

### Integration Tests
- **What**: Test interactions between components, including external dependencies
- **When**: For adapters (controllers, database access, external APIs)
- **How**: Use real infrastructure (databases, message queues) via Docker
- **Run**: Slower, run before commits and in CI
- **Example**: Testing database operations, HTTP endpoints, message processing

### Setup for Integration Tests
- Use `docker-compose.yml` for test infrastructure
- Run: `make docker-up` to start test services
- Run: `make docker-down` to stop test services
- Each test should clean up after itself

## Test Quality Rules

### Test Coverage
- **Coverage is a signal, not a target**: Use coverage to find untested code, not to hit a percentage
- **100% coverage is not the goal**: Focus on testing behavior, not lines of code
- **Check coverage**: Run `make test` with coverage flags
- **Health summary**: Run `make lint-report` for coverage health (defined in `.rules/ci-gates.md`)

### Test Performance
- **Fast tests**: Unit tests should run in milliseconds
- **Slow test handling**: If a test is slow:
  - Fix it to make it faster
  - Move it to integration tests
  - Mark it as slow and run it less frequently
- **Flaky tests**: A flaky test is worse than no test
  - Fix flaky tests immediately
  - Skip flaky tests and create an issue to fix them
- **Suite skipping**: Never skip the entire test suite; skip individual tests if necessary

### Test Maintenance
- **Keep tests up to date**: Update tests when code changes
- **Delete obsolete tests**: Remove tests for deleted code
- **Review test changes**: Test changes should be reviewed just like code changes

## Testing Infrastructure

### Test Files and Directories
- Test files: `<name>_test.go`, `<name>.test.ts`, etc. (language-specific)
- Test directories: `test/`, `__tests__/`, etc.
- Test data: `testdata/` directory

### Test Helpers
- Keep test helpers minimal and focused
- Don't create complex test frameworks
- Test helpers should be simple and easy to understand
- If a test helper is too complex, it's probably doing too much

## CI Integration

- **Test gates**: Defined in `.rules/ci-gates.md`
- **All tests must pass** in CI before merging
- **Test stage**: Part of the CI pipeline (`.github/workflows/ci.yml`)
- **Run locally**: `make test` runs all tests

## Violations to Catch in Review

❌ Tests that don't follow AAA pattern  
❌ Tests that test multiple behaviors  
❌ Vague test names that don't describe behavior  
❌ Tests that use real production data  
❌ Slow tests that aren't marked as integration tests  
❌ Flaky tests that are skipped without a fix plan  
❌ Tests that don't run in CI  
❌ Low test coverage for critical business logic  

## Enforcement

These rules are **always-on** and must be followed for all code. They will be
checked during:
- Code reviews
- Pair programming sessions
- Pull request discussions
- Automated test runs in CI

See `.rules/ci-gates.md` for the test-related quality gates.
