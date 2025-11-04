# Add Error Handling

## Overview

Implement comprehensive error handling for the selected code to make it robust and resilient to failures while maintaining good user experience. Follow Next.js 16 and React 19.2 error handling patterns.

## Context

- Use Next.js 16 error handling patterns (error.tsx, error boundaries)
- Follow React 19.2 error handling best practices
- Consider Server Components vs Client Components error handling
- Implement proper error boundaries and fallbacks
- Use structured error logging

## Steps

1. **Error Detection**
   - Identify potential failure points and edge cases
   - Find unhandled exceptions and error conditions
   - Detect missing validation and boundary checks
   - Analyze async operations and network calls
   - Review Server Actions and API routes
   - Check database queries and external API calls

2. **Error Handling Strategy**
   - Implement try-catch blocks where appropriate
   - Add input validation and sanitization (use Zod schemas)
   - Create meaningful error messages and logging
   - Design graceful degradation for non-critical failures
   - Use error boundaries for React components
   - Implement proper error types and error classes

3. **Recovery Mechanisms**
   - Implement retry logic for transient failures
   - Add fallback options for service unavailability
   - Create circuit breakers for external dependencies
   - Design proper error propagation and handling
   - Use Next.js error boundaries and error.tsx
   - Implement proper error recovery UI

4. **User Experience**
   - Provide clear error messages to users
   - Implement proper error status codes for APIs
   - Add loading states and error boundaries for UI
   - Include helpful suggestions for error resolution
   - Use Suspense boundaries with error fallbacks
   - Implement proper error reporting and monitoring

## Error Handling Patterns

### Server Actions Error Handling
```typescript
'use server'

import { z } from 'zod'

const actionSchema = z.object({
  userId: z.string().uuid(),
  data: z.string().min(1)
})

export async function serverAction(formData: FormData) {
  try {
    // Validate input
    const validated = actionSchema.parse({
      userId: formData.get('userId'),
      data: formData.get('data')
    })
    
    // Perform action
    const result = await performAction(validated)
    return { success: true, data: result }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input' }
    }
    // Log error
    console.error('[ServerAction] Error:', error)
    return { success: false, error: 'An error occurred' }
  }
}
```

### API Route Error Handling
```typescript
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const data = await fetchData()
    return NextResponse.json({ data })
  } catch (error) {
    console.error('[API] Error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### Client Component Error Boundary
```typescript
'use client'
import { ErrorBoundary } from 'react-error-boundary'

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert" className="error-container">
      <h2>Something went wrong</h2>
      <p>{error.message}</p>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  )
}

export function ComponentWithErrorBoundary({ children }) {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      {children}
    </ErrorBoundary>
  )
}
```

### Route-Level Error Handling (error.tsx)
```typescript
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div>
      <h2>Something went wrong!</h2>
      <button onClick={() => reset()}>Try again</button>
    </div>
  )
}
```

### Retry Logic
```typescript
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 3
): Promise<Response> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options)
      if (response.ok) return response
      throw new Error(`HTTP ${response.status}`)
    } catch (error) {
      if (i === maxRetries - 1) throw error
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
    }
  }
  throw new Error('Max retries exceeded')
}
```

## Add Error Handling Checklist

- [ ] All potential failure points and edge cases identified
- [ ] Try-catch blocks implemented where appropriate
- [ ] Input validation and sanitization added (Zod schemas)
- [ ] Meaningful error messages and logging created
- [ ] Retry logic implemented for transient failures
- [ ] Fallback options and circuit breakers added
- [ ] Clear error messages provided to users
- [ ] Proper error status codes implemented for APIs
- [ ] Loading states and error boundaries added for UI
- [ ] Error boundaries implemented for React components
- [ ] Route-level error handling (error.tsx) added
- [ ] Server Actions have proper error handling
- [ ] API routes have proper error handling
- [ ] Database queries have error handling
- [ ] External API calls have error handling
- [ ] Error recovery mechanisms implemented
- [ ] Error monitoring and reporting configured

## Output

Provide:
1. **Error Analysis**: Identified failure points and risks
2. **Error Handling Implementation**: Complete error handling code
3. **Error Types**: Custom error classes if needed
4. **User-Facing Messages**: Clear error messages for users
5. **Logging Strategy**: Structured error logging approach
6. **Recovery Mechanisms**: Retry logic and fallbacks
7. **Testing Recommendations**: How to test error scenarios