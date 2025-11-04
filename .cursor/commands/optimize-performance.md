# Optimize Performance

## Overview

Analyze the selected code for performance bottlenecks and provide optimization recommendations with measurable improvements, while maintaining code quality and readability.

## Context

- Focus on Next.js 16 performance best practices
- Consider React 19.2 performance features
- Optimize for Web Vitals (LCP, FID, CLS)
- Leverage Server Components and Server Actions
- Consider Vercel platform optimizations

## Steps

1. **Performance Analysis**
   - Identify slow algorithms and inefficient data structures
   - Find memory leaks and excessive allocations
   - Detect unnecessary computations and redundant operations
   - Analyze database queries and API calls
   - Review React rendering performance (unnecessary re-renders)
   - Check bundle size and code splitting opportunities
   - Analyze Server Component vs Client Component usage

2. **Optimization Strategies**
   - Suggest algorithm improvements and better data structures
   - Recommend caching strategies (Next.js cache, Vercel KV)
   - Propose lazy loading and pagination solutions
   - Identify opportunities for parallel processing
   - Optimize data fetching patterns
   - Suggest code splitting and dynamic imports
   - Recommend memoization where appropriate

3. **Next.js Specific Optimizations**
   - Convert client components to Server Components where possible
   - Optimize image loading with `next/image`
   - Use proper caching strategies (`revalidate`, `unstable_cache`)
   - Implement proper Suspense boundaries
   - Optimize API routes and Server Actions
   - Use `refresh()` API for targeted cache invalidation

4. **Implementation**
   - Provide optimized code with explanations
   - Include performance impact estimates
   - Suggest profiling and monitoring approaches
   - Consider trade-offs between performance and maintainability
   - Measure before/after metrics

## Performance Optimization Patterns

### Server Component Optimization
```typescript
// Before: Client component fetching data
'use client'
function UserList() {
  const [users, setUsers] = useState([])
  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(setUsers)
  }, [])
  return <div>{/* render users */}</div>
}

// After: Server Component
async function UserList() {
  const users = await db.users.findMany()
  return <div>{/* render users */}</div>
}
```

### Database Query Optimization
```typescript
// Before: N+1 query problem
async function getUsersWithPosts() {
  const users = await db.users.findMany()
  const usersWithPosts = await Promise.all(
    users.map(user => db.posts.findMany({ where: { userId: user.id } }))
  )
}

// After: Single query with join
async function getUsersWithPosts() {
  const users = await db.users.findMany({
    include: { posts: true }
  })
}
```

### Memoization
```typescript
// Before: Recomputing on every render
function ExpensiveComponent({ data }: Props) {
  const processedData = data.map(expensiveTransformation)
  return <div>{/* render */}</div>
}

// After: Memoized computation
import { useMemo } from 'react'

function ExpensiveComponent({ data }: Props) {
  const processedData = useMemo(
    () => data.map(expensiveTransformation),
    [data]
  )
  return <div>{/* render */}</div>
}
```

### Code Splitting
```typescript
// Before: All code loaded upfront
import HeavyComponent from './HeavyComponent'

// After: Dynamic import
import dynamic from 'next/dynamic'

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <LoadingSpinner />,
  ssr: false // if needed
})
```

## Optimize Performance Checklist

- [ ] Identified slow algorithms and inefficient data structures
- [ ] Found memory leaks and excessive allocations
- [ ] Detected unnecessary computations and redundant operations
- [ ] Analyzed database queries and API calls
- [ ] Reviewed React rendering performance
- [ ] Checked bundle size and code splitting opportunities
- [ ] Suggested algorithm improvements and better data structures
- [ ] Recommended caching strategies where appropriate
- [ ] Proposed lazy loading and pagination solutions
- [ ] Identified opportunities for parallel processing
- [ ] Optimized data fetching patterns
- [ ] Suggested code splitting and dynamic imports
- [ ] Converted to Server Components where possible
- [ ] Optimized image loading
- [ ] Implemented proper caching strategies
- [ ] Provided optimized code with explanations
- [ ] Included performance impact estimates
- [ ] Considered trade-offs between performance and maintainability

## Output

Provide:
1. **Performance Analysis**: Identified bottlenecks and issues
2. **Optimization Recommendations**: Specific improvements with code examples
3. **Optimized Code**: Complete optimized implementation
4. **Performance Metrics**: Expected improvements (e.g., "Reduces render time by 40%")
5. **Monitoring Suggestions**: How to measure and verify improvements