# Clean Code Rules

These rules define the code quality standards that all code in this project must follow.
They are **always-on** and apply to all languages, with language-specific additions in
`.rules/<language>-conventions.md`.

## Naming

### General Principles
- **Names MUST reveal intent**: `CalculateInvoiceTotal` is better than `Calc`
- `isValid` is better than `check`
- Spend time on naming — it's the cheapest and most effective documentation

### Specific Rules
- **Booleans**: MUST read as questions (`isReady`, `hasPermission`, `canEdit`)
- **Collections**: MUST be plurals (`cars`, `items`, `users`, `orders`)
- **Avoid**: `data`, `info`, `manager`, `util`, `helper`
- **Consistency**: Use the same term for the same concept throughout the codebase
  - Example: Use `user` everywhere, not `user` in one place and `account` in another

## Functions and Structure

### Function Size and Scope
- **Small**: Functions MUST do **one thing** and do it well
- **Single responsibility**: One function, one task
- **One level of abstraction**: Don't mix high-level and low-level operations

### Control Flow
- **Early returns**: Use early returns instead of deep nesting
- **Guard clauses**: Check preconditions first and return early
- Avoid: Deeply nested if-statements

### Parameters
- **Few parameters**: 0-2 is ideal, 3 is acceptable, more than 3 needs justification
- **No boolean flags**: Never use boolean parameters to control behavior
  - ❌ `processOrder(true)` — what does true mean?
  - ✅ `processOrderWithValidation()` or `processOrderSkipValidation()`
- **Split functions**: If you need a boolean flag, split into two functions

### Code Structure
- **No dead code**: Remove unused code immediately
- **No commented-out code**: Version control remembers; don't leave dead code in comments
- **Fail fast**: Validate inputs at the start of functions and fail immediately

## Errors and Exception Handling

### Error Handling Principles
- **Handle at the right level**: Handle errors at the level that can decide what to do
- **Never swallow errors**: `try { ... } catch (e) {}` with no handling is forbidden
- **Never ignore errors**: `_ = someFunction()` is forbidden (in Go) or ignoring return values

### Error Propagation
- **Wrap with context**: When propagating errors, add context
  - ❌ `return err`
  - ✅ `return fmt.Errorf("failed to create user: %w", err)`
- **Don't lose the stack trace**: Use proper error wrapping

### Comments

- **Why, not what**: Comments MUST explain **why**, not what the code does
  - ❌ `// Increment counter` (the code says this)
  - ✅ `// Increment retry count to handle transient failures`
- **Business rules**: Document business logic that isn't obvious from the code
- **Workarounds**: Document why a workaround is needed
- **Constraints**: Document non-obvious constraints
- **Don't comment the obvious**: If the code clearly shows what it does, no comment needed

## API Design

- **Small public API**: Keep the public surface area as small as possible
- **Documented**: All public APIs MUST be documented
- **Stable**: Public APIs should be stable; prefer adding new functions over changing existing ones

## Code Quality Discipline

### Formatting
- **Always format**: Run `make fmt` before committing
- **Consistent style**: Follow the project's formatting conventions
- **Automated**: Formatting is enforced by `.rules/pre-commit.md` hooks

### Quality Gates
- All quality gates (format, lint, security, tests, build) live in `.rules/ci-gates.md`
- These gates MUST stay green
- Run `make lint` before committing

### Refactoring Principles
- **DRY, but not prematurely**: Duplicate code twice, abstract on the third occurrence
- **Boy-scout rule**: Leave the code cleaner than you found it
- **Small changes**: Make small, incremental improvements rather than large refactors

## Violations to Catch in Review

❌ Function does multiple things  
❌ Deep nesting (more than 3 levels)  
❌ Boolean flag parameters  
❌ More than 3 parameters without justification  
❌ Swallowed or ignored errors  
❌ Dead or commented-out code  
❌ Comments that state the obvious  
❌ Inconsistent naming  

## Enforcement

These rules are **always-on** and must be followed in all code. They will be
checked during:
- Code reviews
- Pair programming sessions
- Pull request discussions
- Automated linting (via `.rules/pre-commit.md`)
