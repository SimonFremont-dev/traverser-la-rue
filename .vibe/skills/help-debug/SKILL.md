---
name: help-debug
description: Analyze user input or file content to generate a probability-based ranking of possible causes, issues, or solutions. Automatically runs after verify step if failures are detected, or can be explicitly invoked. Works at both project-level and feature-level based on context.
input: User text input OR a file path (docs/006-verification.md, docs/005-implementation.md, or any source file) OR output from previous skill
output: docs/007-debug-analysis.md or docs/features/<feature>/006-debug-analysis.md (based on context)
auto-run: after verify step if docs/006-verification.md contains failures
---

# Help-Debug Skill

This skill performs comprehensive root cause analysis on user input or file content, generating
a probability-ranked list of possible causes, issues, or solutions. It integrates seamlessly
into the orchestration workflow and can also be invoked standalone.

## When to Use

The help-debug skill operates in two modes:

### Automatic Mode
- **Trigger**: Automatically runs after the verify step if docs/006-verification.md (or
  feature equivalent) contains any failures
- **Purpose**: Diagnose test failures, lint errors, and quality gate violations
- **Integration**: Part of the orchestrate flow, runs transparently

### Explicit Mode
- **Trigger**: User explicitly invokes the help-debug skill
- **Purpose**: Analyze any user input, file, or artifact on demand
- **Integration**: Standalone or inserted at any point in the workflow

## Context Detection

The help-debug skill automatically determines its scope:

1. **Feature-level**: If a feature specification file exists (docs/features/<feature>/001-spec.md)
   - Input: Looks for docs/features/<feature>/005-verification.md or user-provided file
   - Output: docs/features/<feature>/006-debug-analysis.md
   - Context: Reads docs/001-project-spec.md for global settings

2. **Project-level**: If no feature spec exists or user explicitly requests project-level
   - Input: Looks for docs/006-verification.md or user-provided file
   - Output: docs/007-debug-analysis.md
   - Context: Reads docs/001-project-spec.md for global settings

## Invocation Patterns

### Pattern 1: Automatic After Verify (Recommended)

When orchestrating a project or feature flow, the help-debug skill automatically runs
if verification fails:

```
Project-level:
  verify (fails) -> help-debug -> commit -> pr
  
Feature-level:
  verify (fails) -> help-debug -> commit -> pr
```

**Behavior**:
- Reads the verification output file
- Analyzes all failures and errors
- Generates probability-ranked causes
- Writes debug analysis file
- Continues to commit step

### Pattern 2: Explicit Invocation with File Path

User provides a specific file to analyze:
```
Input: "Analyze src/main.go for potential issues"
Action: help-debug analyzes the file and generates docs/007-debug-analysis.md
```

### Pattern 3: Explicit Invocation with User Text

User provides error messages or symptoms directly:
```
Input: "I am getting: panic: runtime error: invalid memory address or nil pointer dereference"
Action: help-debug analyzes the text and generates docs/007-debug-analysis.md
```

### Pattern 4: Chain from Previous Skill

Debug can consume output from any previous skill:
```
From implement: help-debug analyzes docs/005-implementation.md
From verify: help-debug analyzes docs/006-verification.md (automatic if failures)
From design: help-debug analyzes docs/003-design.md for potential architectural issues
```

## Output Format

The debug analysis file contains structured information with probability rankings:

```markdown
# Debug Analysis

**Analyzed**: [Input file or description]
**Timestamp**: [ISO 8601 timestamp]
**Scope**: [project-level | feature: <feature-name>]
**Trigger**: [automatic | explicit]

---

## Input Summary

[Brief description of what was analyzed, including key findings]
- **Input Type**: [verification | implementation | user-text | source-file]
- **File Path**: [path if applicable]
- **Lines Analyzed**: [X]
- **Issues Detected**: [Y]

---

## Probability-Ranked Root Causes

### High Probability (>70%)

#### 1. [Cause Name] - Probability: [XX]%
- **Category**: [test-failure | lint-error | build-error | runtime-error | design-issue | code-smell]
- **Description**: [Detailed explanation of the issue]
- **Evidence**: 
  > [Direct quotes or references from input that support this diagnosis]
- **Impact**: [high | medium | low] - [Description of impact]
- **Confidence Factors**:
  - Pattern match: [score]/100
  - Context relevance: [score]/100
  - Frequency in similar projects: [score]/100
  - Severity correlation: [score]/100
- **Recommended Actions**:
  1. [First action to take]
  2. [Second action if first doesn't resolve]
- **Related Documentation**: [Links to relevant docs or rules]

### Medium Probability (40-70%)

[Same structure as high probability]

### Low Probability (<40%)

[Same structure as high probability]

---

## Detailed Analysis by Category

### Test Failures (if applicable)
| # | Test Name | Failure Type | Probability | Suggested Fix |

### Lint/Quality Gate Violations (if applicable)
| # | Rule | File:Line | Severity | Probability | Fix |

---

## Summary Statistics

| Metric | Count | Percentage |
|--------|-------|------------|
| High Probability Causes | X | XX% |
| Medium Probability Causes | Y | XX% |
| Low Probability Causes | Z | XX% |
| **Total Causes Identified** | **X+Y+Z** | **100%** |

- **Total Probability Weight**: [sum]%
- **Most Likely Root Cause**: [top cause name] at [XX]%

---

## Context-Specific Recommendations

Based on project specifications from docs/001-project-spec.md:
- Language-Specific (Go/Node/Python/React)
- Framework-Specific
- Database-Specific (PostgreSQL/MySQL/SQLite)

---

## Next Steps

### Immediate Actions (High Priority)
1. [Action 1] - Addresses: [Cause names]
2. [Action 2] - Addresses: [Cause names]

### Follow-up Actions (Medium Priority)
1. [Action 3]
2. [Action 4]

---

## Related Files
- **Input File**: [path]
- **Project Spec**: docs/001-project-spec.md
```

## Probability Calculation Methodology

The help-debug skill uses a weighted scoring system:

### Scoring Components

1. **Pattern Matching (40% weight)**: Matches error messages, stack traces, and code patterns
2. **Context Analysis (30% weight)**: Analyzes project context from docs/001-project-spec.md
3. **Frequency Analysis (20% weight)**: Considers how common each issue is in similar projects
4. **Severity Correlation (10% weight)**: Correlates symptom severity with likely root causes

### Probability Formula

```
Final Probability = 
  (Pattern Score * 0.40) + (Context Score * 0.30) + 
  (Frequency Score * 0.20) + (Severity Score * 0.10)
```

All scores are normalized to 0-100% range before weighting.

## Integration with Orchestration

### Project-Level Workflow
```
Step 1: project-spec     -> docs/001-project-spec.md
Step 2: setup-project    -> docs/002-setup.md
Step 3: design           -> docs/003-design.md
Step 4: plan             -> docs/tasks/001-*.md, ...
Step 5: implement        -> docs/005-implementation.md
Step 6: verify           -> docs/006-verification.md
Step 7: help-debug       -> docs/007-debug-analysis.md  [AUTO-RUN if verify has failures]
Step 8: commit           -> docs/008-commits.md
Step 9: pr               -> docs/009-pr.md
```

**Auto-run Logic**: IF docs/006-verification.md contains failures THEN run help-debug

### Feature-Level Workflow
```
Step 1: feature-spec     -> docs/features/<feature>/001-spec.md + git branch
Step 2: design           -> docs/features/<feature>/002-design.md
Step 3: plan             -> docs/features/<feature>/tasks/001-*.md, ...
Step 4: implement        -> docs/features/<feature>/004-implementation.md
Step 5: verify           -> docs/features/<feature>/005-verification.md
Step 6: help-debug       -> docs/features/<feature>/006-debug-analysis.md  [AUTO-RUN if verify has failures]
Step 7: commit           -> docs/features/<feature>/007-commits.md
Step 8: pr               -> docs/features/<feature>/008-pr.md
```

**Auto-run Logic**: IF docs/features/<feature>/005-verification.md contains failures THEN run help-debug

## Context from Project Spec

Always reference docs/001-project-spec.md for:
- **Language (Go/Node/Python/React)**: Determines language-specific patterns
- **Database (PostgreSQL/MySQL/SQLite)**: Determines database-specific issues
- **Framework**: Determines framework-specific patterns
- **Quality Gates**: Determines which linting and security rules apply

## Common Analysis Types

### 1. Test Failures
- Flaky tests (intermittent failures)
- Race conditions (concurrency-related)
- Incorrect assertions
- Missing test setup/teardown
- Environment-specific issues
- Timeout issues

### 2. Lint/Quality Gate Failures
- Style violations (low probability, easy to fix)
- Security vulnerabilities (high probability, critical)
- Performance anti-patterns (medium probability)
- Code complexity issues (medium probability)

### 3. Build Errors
- Missing dependencies
- Syntax errors
- Type mismatches
- Configuration issues

### 4. Runtime Errors
- Null pointer dereferences
- Index out of bounds
- Division by zero
- Resource exhaustion
- Permission issues

### 5. Code Review
- Anti-patterns
- Code smells
- Potential bugs
- Performance bottlenecks
- Security issues

## File Naming Conventions

- **Project-level**: docs/007-debug-analysis.md
- **Feature-level**: docs/features/<feature>/006-debug-analysis.md
- **Overwrite behavior**: Each run overwrites previous analysis for the same scope

## Quality Gates for Debug Output

When generating debug analysis:
- At least 3 potential causes are identified
- Each cause has: name, probability, description, evidence, action
- Probabilities sum to approximately 100% across all categories
- Highest probability cause is clearly marked and at the top
- Every cause has at least one actionable recommendation
- Every cause has supporting evidence from the input

## Template Files

## Error Handling

### Input Not Found
1. Check if user provided text input instead
2. If not, list available files that can be analyzed
3. Prompt user to select or provide input

### No Issues Found
1. Generate analysis with "No issues detected" as primary finding
2. Include confidence level in the assessment
3. Suggest preventive measures and best practices

### Empty Input
Return error message with usage instructions

## Performance Considerations

- Large files (> 10,000 lines): Analyze first 5,000 lines and note truncation
- Multiple files: Analyze up to 10 files and summarize
- Timeout: Analysis should complete within 60 seconds

## Example Usage

### Example 1: Automatic After Verification Failure
```
User: "Run orchestrate for my feature"
Flow: feature-spec -> design -> plan -> implement -> verify (FAILS)
Trigger: help-debug auto-runs
Output: docs/features/my-feature/006-debug-analysis.md
```

### Example 2: Explicit File Analysis
```
User: "Use help-debug on src/database/connection.go"
Output: docs/007-debug-analysis.md
```

### Example 3: User Text Analysis
```
User: "Use help-debug: My Go app crashes with panic: runtime error: invalid memory address"
Output: docs/007-debug-analysis.md
```

## Integration Checklist

When connecting help-debug to orchestration:
- [ ] Check if verification file exists and contains failures
- [ ] Determine scope (project-level or feature-level)
- [ ] Read docs/001-project-spec.md for context
- [ ] Generate appropriate output path
- [ ] Ensure all probabilities sum correctly
- [ ] Include actionable recommendations
- [ ] Reference the analyzed input file

## Customization

### Adding Language-Specific Patterns

Add to `.rules/debug.md`:
```markdown
## Go Patterns
- Error: "panic: runtime error: invalid memory address"
  - Causes: Nil pointer dereference (95%), Use of uninitialized pointer (90%)
  - Solutions: Add nil checks before dereferencing

## Node Patterns
- Error: "Maximum call stack size exceeded"
  - Causes: Infinite recursion (90%), Circular dependency (80%)
  - Solutions: Check recursive function base cases
```

### Adding Project-Specific Rules

Create `.rules/debug.md` in your project:
```markdown
# Project-Specific Debug Rules

## Custom Error Patterns
- Pattern: "connection refused to database"
  - Probability: 85%
  - Causes: Database service not running, Incorrect connection string
  - Solutions: Check database service status, Verify connection string

## Ignored Patterns
- Pattern: "deprecated API warning"
  - Action: ignore (low priority)
```

## Best Practices

1. **Always check verification results**: If verification fails, help-debug should run
2. **Reference project context**: Use project-spec for language/framework-specific analysis
3. **Provide actionable recommendations**: Every diagnosis should have a clear next step
4. **Be conservative with probabilities**: Do not overstate confidence in uncertain diagnoses
5. **Include evidence**: Always cite specific evidence from the input
6. **Rank by impact**: High-impact issues should appear first, even if slightly lower probability
7. **Consider false positives**: Note when a diagnosis might be a false positive
8. **Update patterns regularly**: Keep pattern databases up to date with new issues
