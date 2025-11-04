# Refactor Code

## Overview

Refactor the selected code to improve quality, maintainability, and performance while maintaining the same functionality. Provide refactored code with clear explanations of improvements.

## Context

- Follow ProjectPilot's code quality principles (see `code-quality.mdc`)
- Maintain Next.js 16 and React 19.2 best practices
- Preserve existing functionality and API contracts
- Consider TypeScript strict mode requirements

## Steps

1. **Code Quality Improvements**
   - Extract reusable functions or components
   - Eliminate code duplication (DRY principle)
   - Improve variable and function naming (descriptive, meaningful)
   - Simplify complex logic and reduce nesting
   - Apply Single Responsibility Principle
   - Use early returns to reduce complexity

2. **Performance Optimizations**
   - Identify and fix performance bottlenecks
   - Optimize algorithms and data structures
   - Reduce unnecessary computations and re-renders
   - Improve memory usage
   - Consider React Server Components for server-side rendering
   - Use proper memoization where appropriate

3. **Maintainability Enhancements**
   - Make code more readable and self-documenting
   - Add JSDoc comments for complex logic (explain "why", not "what")
   - Follow SOLID principles and design patterns
   - Improve error handling and edge case coverage
   - Ensure proper TypeScript typing
   - Organize imports and structure code logically

4. **Next.js & React Specific**
   - Convert to Server Components where possible
   - Optimize client component usage
   - Improve data fetching patterns
   - Enhance error boundaries
   - Better use of Suspense boundaries

## Refactoring Patterns

### Extract Reusable Functions
```typescript
// Before: Duplicated logic
function ComponentA() {
  const result = data.map(item => item.value * 2).filter(v => v > 10)
}

function ComponentB() {
  const result = items.map(item => item.value * 2).filter(v => v > 10)
}

// After: Extracted reusable function
function processItems<T extends { value: number }>(items: T[]): number[] {
  return items.map(item => item.value * 2).filter(v => v > 10)
}
```

### Simplify Complex Conditionals
```typescript
// Before: Nested conditionals
function calculateDiscount(price: number): number {
  if (price > 100) {
    if (isPremium) {
      return price * 0.2
    } else {
      return price * 0.1
    }
  } else {
    return 0
  }
}

// After: Extracted logic with early returns
function getDiscountRate(price: number, isPremium: boolean): number {
  if (price <= 100) return 0
  return isPremium ? 0.2 : 0.1
}

function calculateDiscount(price: number, isPremium: boolean): number {
  return price * getDiscountRate(price, isPremium)
}
```

### Improve Component Structure
```typescript
// Before: Mixed concerns
function UserProfile({ user }: Props) {
  const [data, setData] = useState(null)
  useEffect(() => {
    fetch(`/api/users/${user.id}`).then(r => r.json()).then(setData)
  }, [user.id])
  // ... rendering logic mixed with data fetching
}

// After: Separated concerns (Server Component)
async function UserProfile({ user }: Props) {
  const data = await getUserData(user.id)
  return <UserProfileView data={data} />
}
```

## Refactor Code Checklist

- [ ] Extracted reusable functions or components
- [ ] Eliminated code duplication
- [ ] Improved variable and function naming
- [ ] Simplified complex logic and reduced nesting
- [ ] Applied Single Responsibility Principle
- [ ] Identified and fixed performance bottlenecks
- [ ] Optimized algorithms and data structures
- [ ] Reduced unnecessary computations
- [ ] Made code more readable and self-documenting
- [ ] Added appropriate comments for complex logic
- [ ] Followed SOLID principles and design patterns
- [ ] Improved error handling and edge case coverage
- [ ] Ensured proper TypeScript typing
- [ ] Optimized for Next.js 16 patterns (Server Components)
- [ ] Maintained existing functionality
- [ ] Preserved API contracts

## Output

Provide:
1. **Refactored Code**: Complete, working refactored implementation
2. **Improvement Summary**: List of changes made and why
3. **Before/After Comparison**: Side-by-side or inline diff showing improvements
4. **Testing Recommendations**: What to test after refactoring