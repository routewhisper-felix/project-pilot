# Security Review

## Overview

Perform a comprehensive security review of the selected code or current file. Identify security vulnerabilities and provide specific remediation steps with code examples for each issue found.

## Context

- Review code in the context of Next.js 16, React 19.2, and Server Components
- Consider Vercel platform security best practices
- Focus on Next.js App Router specific security patterns
- Account for Server Actions and API route security

## Steps

1. **Authentication & Authorization Review**
   - Verify authentication mechanisms are properly implemented
   - Check authorization controls and permission systems
   - Review session management and token handling (NextAuth.js patterns)
   - Ensure secure password policies and storage (hashing, salting)
   - Verify workspace-level access controls in multi-tenant context

2. **Input Validation & Sanitization**
   - Identify SQL injection vulnerabilities (especially with Drizzle ORM)
   - Check for XSS and CSRF attack vectors
   - Validate all user inputs and API parameters
   - Review file upload and processing security
   - Check Server Action input validation
   - Verify Zod schema validation for all inputs

3. **Data Protection**
   - Ensure sensitive data encryption at rest and in transit
   - Check for data exposure in logs and error messages
   - Review API responses for information leakage
   - Verify proper secrets management (environment variables)
   - Check for hardcoded credentials or API keys
   - Review Vercel KV and Postgres data access patterns

4. **Infrastructure Security**
   - Review dependency security (check `package.json` for known vulnerabilities)
   - Check HTTPS configuration and certificate validation
   - Analyze CORS policies and security headers
   - Review environment variable and configuration security
   - Verify Vercel Edge Config access patterns
   - Check rate limiting implementation

5. **Next.js Specific Security**
   - Review Server Component security (no client-side data leakage)
   - Check Server Actions for proper validation
   - Verify API route authentication and authorization
   - Review middleware security patterns
   - Check for sensitive data in client components

## Security Review Checklist

- [ ] Authentication mechanisms verified and secure
- [ ] Authorization controls and permission systems checked
- [ ] Session management and token handling reviewed
- [ ] Secure password policies and storage verified
- [ ] SQL injection vulnerabilities identified and addressed
- [ ] XSS and CSRF attack vectors checked
- [ ] All user inputs and API parameters validated
- [ ] File upload and processing security reviewed
- [ ] Sensitive data encryption verified (at rest and in transit)
- [ ] Data exposure in logs and error messages checked
- [ ] API responses reviewed for information leakage
- [ ] Proper secrets management verified
- [ ] Dependency security reviewed
- [ ] HTTPS configuration verified
- [ ] CORS policies and security headers analyzed
- [ ] Environment variable security reviewed
- [ ] Server Actions input validation verified
- [ ] Rate limiting implementation checked

## Output Format

For each security issue identified, provide:
1. **Issue Description**: Clear explanation of the vulnerability
2. **Severity**: High/Medium/Low
3. **Location**: File and line number where issue exists
4. **Impact**: Potential consequences if exploited
5. **Remediation**: Step-by-step fix with code examples
6. **Prevention**: Best practices to prevent similar issues

## Example Remediation Template

```typescript
// ❌ INSECURE
export async function getUserData(userId: string) {
  const user = await db.query(`SELECT * FROM users WHERE id = ${userId}`)
  return user
}

// ✅ SECURE
import { z } from 'zod'

const userIdSchema = z.string().uuid()

export async function getUserData(userId: string) {
  // Validate input
  const validatedUserId = userIdSchema.parse(userId)
  
  // Use parameterized query
  const user = await db.query(
    'SELECT id, email, name FROM users WHERE id = $1',
    [validatedUserId]
  )
  
  // Don't expose sensitive fields
  return {
    id: user.id,
    email: user.email,
    name: user.name
  }
}
```