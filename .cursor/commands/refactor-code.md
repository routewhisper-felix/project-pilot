# Refactor Code

## Overview

Refactor the selected code to improve quality, maintainability, and performance while maintaining the same functionality. Provide refactored code with clear explanations of improvements.

## Context

- Follow ProjectPilot's code quality principles (see `code-quality.mdc`)
- Maintain Next.js 16 and React 19.2 best practices
- Preserve existing functionality and API contracts
- Consider TypeScript strict mode requirements

### Current Milestone: Modular Architecture

ProjectPilot has implemented a **modular architecture** with extensible modules that can be added to businesses. This milestone introduces:

- **Module Registry System**: Centralized registration and discovery of modules
- **Module Factory Pattern**: Type-safe module creation with validation
- **Module Generator Pattern**: AI-powered content generation for modules
- **Module Component Registry**: Dynamic component loading for module UI
- **Module Base Components**: Shared UI patterns and state management
- **Module Definitions**: Type-safe schemas and metadata
- **Module Service Layer**: Separation of business logic from storage

**Important**: Many more modules are planned for the future. The codebase must be:
- **Highly scalable**: Support 10+ modules without architectural changes
- **Modular**: Each module should be self-contained and independently extensible
- **Professional**: Follow enterprise-grade design patterns and best practices
- **Maintainable**: Easy to add new modules without modifying existing code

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

5. **Module Architecture & Scalability**
   - Ensure modules follow the established registry pattern
   - Verify module definitions are properly typed and validated
   - Check that module generators extend BaseModuleGenerator
   - Confirm module components use ModuleBase for shared patterns
   - Validate module service layer separation of concerns
   - Ensure new modules can be added without modifying core code
   - Check for code duplication across module implementations
   - Verify module data types use discriminated unions properly
   - Ensure module registries use singleton pattern correctly
   - Validate module component lazy loading and code splitting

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

### Module Architecture Patterns

#### Module Definition Pattern
```typescript
// Before: Inline module definition without type safety
const module = {
  type: 'my-module',
  name: 'My Module',
  // No validation, no schema
}

// After: Proper module definition with Zod schema
import { z } from 'zod'

export const myModuleDefinition: ModuleDefinition = {
  type: 'my-module',
  name: 'My Module',
  description: 'Module description',
  category: 'Analysis',
  schema: z.object({
    data: z.string(),
    metadata: z.object({
      version: z.string(),
    }),
  }),
  icon: '📊',
}
```

#### Module Generator Pattern
```typescript
// Before: Generator without base class, duplicated context building
class MyModuleGenerator {
  async generate(business, wizardData) {
    // Duplicated context building logic
    const context = {
      businessName: business.name,
      dateStr: new Date().toLocaleDateString(),
      // ... more duplicated code
    }
    // Generation logic
  }
}

// After: Extends BaseModuleGenerator, uses shared utilities
class MyModuleGenerator extends BaseModuleGenerator {
  async generate(business, wizardData, modules, moduleData, qualityLevel) {
    this.validateBusinessForGeneration(business, wizardData)
    const context = this.buildContext(business, wizardData, modules, moduleData, qualityLevel)
    // Generation logic using context
  }
}
```

#### Module Component Pattern
```typescript
// Before: Module component without base, duplicated state handling
function MyModuleComponent({ module }: Props) {
  const [isLoading, setIsLoading] = useState(module.status === 'pending')
  // Duplicated loading/error state logic
  
  if (module.status === 'pending') {
    return <div>Loading...</div>
  }
  // Component logic
}

// After: Uses ModuleBase for shared patterns
import ModuleBase from '@/components/modules/ModuleBase'

function MyModuleComponent({ module, business, onUpdate }: ModuleComponentProps) {
  return (
    <ModuleBase module={module} icon="📊" title="My Module">
      {/* Component-specific content */}
    </ModuleBase>
  )
}
```

#### Module Registry Pattern
```typescript
// Before: Direct module imports, tight coupling
import { businessSummaryModule } from './modules/business-summary'
import { brandToneModule } from './modules/brand-tone'
// Adding new module requires modifying this file

// After: Registry pattern, extensible without core changes
const registry = getModuleRegistry()
registry.register(myNewModuleDefinition)
// New modules can be registered without modifying core code
```

#### Module Service Layer Pattern
```typescript
// Before: Business logic mixed with storage operations
async function createModule(businessId, type) {
  // Direct database access
  const module = await db.businessModule.create({
    data: { businessId, type, data: {}, status: 'pending' }
  })
  // Business logic mixed in
  if (type === 'special-type') {
    // Special handling
  }
  return module
}

// After: Service layer separates concerns
class ModuleService {
  async createModule(businessId: string, type: ModuleType) {
    const moduleData = createModuleData({ businessId, moduleType: type })
    return this.storageService.createModule(businessId, type, moduleData)
  }
}
```

#### Scalable Module Data Types
```typescript
// Before: Union type without discriminated union
type ModuleData = BusinessSummaryData | BrandToneData | MyModuleData
// Type narrowing is difficult

// After: Discriminated union for type safety
type ModuleData =
  | ({ type: 'business-summary' } & BusinessSummaryData)
  | ({ type: 'brand-tone-guide' } & BrandToneGuideData)
  | ({ type: 'my-module' } & MyModuleData)
  | ({ type: string } & Record<string, unknown>)

// Easy type narrowing
if (data.type === 'business-summary') {
  // TypeScript knows this is BusinessSummaryData
}
```

## Refactor Code Checklist

### General Code Quality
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

### Module Architecture & Scalability
- [ ] Module follows registry pattern (registered in definitions/index.ts)
- [ ] Module definition includes proper Zod schema validation
- [ ] Module generator extends BaseModuleGenerator
- [ ] Module component uses ModuleBase for shared UI patterns
- [ ] Module data type uses discriminated union pattern
- [ ] Module can be added without modifying core registry/service code
- [ ] No code duplication across module implementations
- [ ] Module registries use singleton pattern correctly
- [ ] Module components use lazy loading and code splitting
- [ ] Module service layer properly separates business logic
- [ ] Module follows established file structure and naming conventions
- [ ] Module is self-contained and independently testable

## Module-Specific Refactoring Considerations

When refactoring module-related code, consider:

### Scalability for Many Modules
- **Registry Pattern**: Ensure all modules use the registry system for discovery
- **Factory Pattern**: Use factory functions for consistent module creation
- **Base Classes**: Leverage base classes (BaseModuleGenerator, ModuleBase) to avoid duplication
- **Type Safety**: Use discriminated unions for module data types
- **Lazy Loading**: Module components should be lazy-loaded to reduce bundle size
- **Code Splitting**: Each module should be in its own code-split chunk

### Adding New Modules Checklist
When reviewing code for adding new modules, verify:
1. Module definition file exists in `lib/modules/definitions/`
2. Module definition exported in `lib/modules/definitions/index.ts`
3. Module data type added to discriminated union in `lib/modules/types.ts`
4. Module generator extends `BaseModuleGenerator` in `lib/modules/generators/`
5. Module generator registered in `lib/modules/generators/registry.ts`
6. Module component uses `ModuleBase` in `components/modules/`
7. Module component registered in `lib/modules/components.tsx`
8. Module validation schema in `lib/modules/validation.ts`
9. No modifications to core registry, service, or factory code

### Common Module Refactoring Issues
- **Duplication**: Extract shared logic to base classes or utilities
- **Tight Coupling**: Use dependency injection and interfaces
- **Type Safety**: Ensure discriminated unions for proper type narrowing
- **Performance**: Lazy load components, use code splitting
- **Maintainability**: Each module should be self-contained

## Output

Provide:
1. **Refactored Code**: Complete, working refactored implementation
2. **Improvement Summary**: List of changes made and why
3. **Before/After Comparison**: Side-by-side or inline diff showing improvements
4. **Testing Recommendations**: What to test after refactoring
5. **Scalability Impact**: How changes affect ability to add future modules
6. **Module Architecture Compliance**: Verification that refactored code follows module patterns