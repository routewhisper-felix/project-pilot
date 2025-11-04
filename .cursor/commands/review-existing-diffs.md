# Review Existing Diffs

## Overview

Perform a quick quality review of current git diffs to surface risky areas, ensure polish, and flag follow-up actions for deeper review. Focus on code quality, security, and Next.js 16 best practices.

## Context

- Review changes in the context of ProjectPilot's codebase
- Check adherence to Next.js 16 and React 19.2 patterns
- Verify compliance with project rules and conventions
- Ensure security and performance considerations

## Steps

1. **Scan Recent Changes**
   - List open branches or pending commits requiring review
   - Examine side-by-side diffs focusing on new or modified files
   - Note files or modules with large or complex edits
   - Identify files that need attention (new features, refactors, bug fixes)

2. **Code Quality Assessment**
   - Watch for TODOs, debug code, or commented blocks needing cleanup
   - Verify naming, formatting, and imports follow project standards
   - Check TypeScript types and strict mode compliance
   - Ensure error handling is properly implemented
   - Verify tests or documentation were updated when behavior changed

3. **Security & Best Practices**
   - Check for security vulnerabilities (hardcoded secrets, SQL injection, XSS)
   - Verify input validation and sanitization
   - Review authentication and authorization patterns
   - Check for performance issues (unnecessary re-renders, inefficient queries)
   - Verify Next.js 16 best practices (Server Components, proper caching)

4. **Flag Next Actions**
   - Mark sections that warrant full review or pair programming
   - Capture questions or uncertainties to raise with the author
   - Document any quick fixes that can be applied immediately
   - Identify areas needing additional testing or documentation

## Review Focus Areas

### Code Structure
- [ ] Proper component organization
- [ ] Correct use of Server vs Client Components
- [ ] Appropriate separation of concerns
- [ ] Clean imports and dependencies

### TypeScript
- [ ] Proper type definitions
- [ ] No `any` types (use `unknown` with type guards)
- [ ] Interfaces vs types used correctly
- [ ] Strict mode compliance

### Next.js 16 Patterns
- [ ] Server Components used where appropriate
- [ ] Proper async/await patterns
- [ ] Correct use of `refresh()` API if applicable
- [ ] Proper error boundaries and loading states
- [ ] Appropriate caching strategies

### Security
- [ ] No hardcoded secrets
- [ ] Input validation implemented
- [ ] Proper authentication/authorization
- [ ] No SQL injection vulnerabilities
- [ ] XSS and CSRF protection

### Performance
- [ ] No unnecessary re-renders
- [ ] Efficient database queries
- [ ] Proper code splitting
- [ ] Image optimization

## Review Checklist

- [ ] High-risk files identified
- [ ] Debugging artifacts removed or flagged
- [ ] Style and conventions validated
- [ ] TypeScript types verified
- [ ] Security issues checked
- [ ] Performance concerns identified
- [ ] Tests/docs updates confirmed or requested
- [ ] Next.js 16 patterns verified
- [ ] Follow-up items recorded for deeper review
- [ ] Quick fixes documented

## Output Format

For each review, provide:
1. **Summary**: Overview of changes reviewed
2. **Issues Found**: List of problems with severity (High/Medium/Low)
3. **Suggestions**: Specific improvements with code examples
4. **Questions**: Items to clarify with the author
5. **Quick Fixes**: Simple fixes that can be applied immediately
6. **Follow-up**: Areas needing deeper review or additional work