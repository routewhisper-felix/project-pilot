# Debug Issue

## Overview

Help debug the current issue by walking through the debugging process systematically and providing clear, actionable solutions. Use systematic debugging approaches to identify root causes.

## Context

- Debug in the context of Next.js 16 and React 19.2
- Consider Server Components vs Client Components behavior
- Account for async operations and Server Actions
- Use proper logging and debugging tools

## Steps

1. **Problem Analysis**
   - Identify the specific problem or error
   - Understand expected vs actual behavior
   - Collect error messages, stack traces, and logs
   - Reproduce the issue consistently
   - Trace the execution flow to find the root cause

2. **Debugging Strategy**
   - Add appropriate logging statements (use structured logging)
   - Suggest debugging tools and techniques
   - Identify key variables and states to monitor
   - Recommend breakpoint locations
   - Use browser DevTools for client-side issues
   - Use server logs for server-side issues

3. **Root Cause Investigation**
   - Check data flow and state management
   - Verify async operations and promises
   - Review Server Component vs Client Component boundaries
   - Check API responses and database queries
   - Verify environment variables and configuration
   - Review recent changes that might have caused the issue

4. **Solution Approach**
   - Propose potential fixes with explanations
   - Consider multiple solution approaches
   - Evaluate trade-offs of different approaches
   - Provide step-by-step resolution plan
   - Ensure fixes don't introduce new issues

5. **Prevention**
   - Suggest ways to prevent similar issues
   - Recommend additional tests or checks
   - Identify code patterns that could be improved
   - Suggest better error handling
   - Recommend monitoring and alerting

## Debugging Techniques

### Logging
```typescript
// Structured logging
console.log('[Component]', {
  action: 'fetchData',
  userId: userId,
  timestamp: new Date().toISOString()
})

// Server-side logging
import { logger } from '@/lib/logger'
logger.info('User action', { userId, action })
```

### Error Boundaries
```typescript
// Client Component error boundary
'use client'
import { ErrorBoundary } from 'react-error-boundary'

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert">
      <h2>Something went wrong:</h2>
      <pre>{error.message}</pre>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  )
}
```

### Debugging Server Components
```typescript
// Add logging to Server Components
async function ServerComponent() {
  console.log('[Server] Fetching data')
  const data = await fetchData()
  console.log('[Server] Data received', { count: data.length })
  return <div>{/* render */}</div>
}
```

### Debugging Async Operations
```typescript
// Track async operations
async function handleAction() {
  try {
    console.log('[Action] Starting')
    const result = await performAction()
    console.log('[Action] Success', result)
    return result
  } catch (error) {
    console.error('[Action] Error', error)
    throw error
  }
}
```

## Debug Issue Checklist

- [ ] Specific problem or error identified
- [ ] Expected vs actual behavior understood
- [ ] Error messages and stack traces collected
- [ ] Issue reproduced consistently
- [ ] Execution flow traced to find root cause
- [ ] Appropriate logging statements added
- [ ] Debugging tools and techniques suggested
- [ ] Key variables and states identified
- [ ] Breakpoint locations recommended
- [ ] Root cause investigated thoroughly
- [ ] Potential fixes proposed with explanations
- [ ] Multiple solution approaches considered
- [ ] Trade-offs evaluated
- [ ] Step-by-step resolution plan provided
- [ ] Ways to prevent similar issues suggested
- [ ] Additional tests or checks recommended

## Output

Provide:
1. **Problem Summary**: Clear description of the issue
2. **Root Cause Analysis**: Why the issue is occurring
3. **Debugging Steps**: How to investigate and verify
4. **Solution**: Complete fix with code examples
5. **Testing**: How to verify the fix works
6. **Prevention**: How to avoid similar issues