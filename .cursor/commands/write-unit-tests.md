# Write Unit Tests

## Overview

Create comprehensive unit tests for the selected code or current file. Generate test files following ProjectPilot's testing conventions and ensure high code coverage with proper mocking and isolation.

## Context

- Use Vitest as the testing framework (aligned with Next.js 16 and ProjectPilot stack)
- Follow TypeScript best practices for type-safe tests
- Leverage Next.js 16 App Router patterns for testing Server Components
- Use server-side testing utilities for Server Actions and API routes

## Steps

1. **Analyze Code Structure**
   - Identify all public methods and functions to test
   - Determine dependencies that need mocking
   - Understand the component or function's behavior and edge cases
   - Review existing test patterns in the project

2. **Test Coverage Planning**
   - Map out test cases for happy paths
   - Identify edge cases and boundary conditions
   - Plan error handling and exception scenarios
   - Consider async operations and promises

3. **Test Implementation**
   - Use descriptive test names following the pattern: `describe('Component/Function', () => { it('should do X when Y', ...) })`
   - Follow Arrange-Act-Assert (AAA) pattern
   - Group related tests with `describe` blocks
   - Mock external dependencies (API calls, database, file system)
   - Use proper TypeScript types for test data

4. **Test Quality**
   - Ensure tests are independent and can run in any order
   - Make tests deterministic (no random data, fixed timestamps)
   - Keep tests focused on one behavior
   - Add helpful assertion messages
   - Verify cleanup after tests

## Implementation Guidelines

### For React Components
```typescript
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

describe('ComponentName', () => {
  it('should render correctly', () => {
    render(<ComponentName />)
    expect(screen.getByText('Expected Text')).toBeInTheDocument()
  })
})
```

### For Server Actions
```typescript
import { describe, it, expect, vi } from 'vitest'
import { createMocks } from 'node-mocks-http'

describe('serverAction', () => {
  it('should handle success case', async () => {
    // Mock dependencies
    // Test the action
    // Assert results
  })
})
```

### For Utility Functions
```typescript
import { describe, it, expect } from 'vitest'
import { functionName } from './utils'

describe('functionName', () => {
  it('should return expected result for valid input', () => {
    const result = functionName(validInput)
    expect(result).toEqual(expectedOutput)
  })
})
```

## Checklist

- [ ] All public methods and functions have test coverage
- [ ] Edge cases and boundary conditions are tested
- [ ] Both positive and negative scenarios are covered
- [ ] External dependencies are properly mocked
- [ ] Tests follow project's testing framework conventions (Vitest)
- [ ] Test names are clear and descriptive
- [ ] Arrange-Act-Assert pattern is followed
- [ ] Tests are independent and isolated
- [ ] Tests are deterministic and repeatable
- [ ] Happy path scenarios are tested
- [ ] Error handling and exception cases are tested
- [ ] Test file is created in the appropriate location (e.g., `__tests__/` or `.test.ts`)

## Output

Generate a complete test file with:
- Proper imports and setup
- All test cases implemented
- TypeScript types for test data
- Mock implementations for external dependencies
- Clear test descriptions and assertions