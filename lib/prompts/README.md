# Prompt Versioning System

## Overview

The prompt versioning system allows multiple versions of prompts to run simultaneously in the same deployed environment. This enables A/B testing, gradual rollouts, and version comparison without requiring separate deployments.

## Version Selection

### Methods

1. **Query Parameter** (Highest Priority)
   ```
   GET /api/chat?promptVersion=1.2.3
   GET /api/chat?promptVersions=1.2.3,1.3.0
   ```

2. **Header**
   ```
   X-Prompt-Version: 1.2.3
   X-Prompt-Versions: 1.2.3,1.3.0
   ```

3. **Request Body**
   ```json
   {
     "messages": [...],
     "promptVersion": "1.2.3",
     "promptVersions": ["1.2.3", "1.3.0"]
   }
   ```

4. **Cookie** (for persistent version assignment)
   ```
   prompt-version=1.2.3
   ```

5. **Session** (for A/B testing)
   ```
   session.promptVersion = "1.2.3"
   ```

### Priority Order

1. Query parameter
2. Header
3. Request body
4. Cookie
5. Session
6. Default (latest stable)

## Version States

- **stable**: Production-ready, default version
- **beta**: Testing version, accessible via explicit version specification
- **experimental**: Early development, not recommended for production
- **deprecated**: Marked for removal, still accessible but with warnings

## Usage Examples

### Single Version

```typescript
// Use specific version
const response = await fetch('/api/chat?promptVersion=1.2.3', {
  method: 'POST',
  body: JSON.stringify({
    messages: [{ role: 'user', content: 'Hello' }],
    agent: 'researcher',
  }),
})
```

### Version Comparison

```typescript
// Compare multiple versions
const response = await fetch('/api/chat?promptVersions=1.2.3,1.3.0', {
  method: 'POST',
  body: JSON.stringify({
    messages: [{ role: 'user', content: 'Test' }],
  }),
})
```

### A/B Testing

```typescript
// Assign version to session for consistent testing
const session = {
  promptVersion: Math.random() > 0.5 ? '1.2.3' : '1.3.0',
}

const response = await fetch('/api/chat', {
  method: 'POST',
  headers: {
    'X-Session-Id': sessionId,
  },
  body: JSON.stringify({
    messages: [{ role: 'user', content: 'Test' }],
    context: { sessionId, promptVersion: session.promptVersion },
  }),
})
```

## Testing API

### Simulate Conversations

```typescript
POST /api/test/simulate
{
  "promptVersions": ["1.2.3", "1.3.0"],
  "scenarios": [
    {
      "name": "Market research",
      "messages": [
        { "role": "user", "content": "Research target market" }
      ]
    }
  ],
  "agent": "researcher"
}
```

### Compare Versions

```typescript
POST /api/test/compare
{
  "promptVersions": ["1.2.3", "1.3.0"],
  "scenarios": [
    {
      "name": "Test scenario",
      "messages": [
        { "role": "user", "content": "Test message" }
      ]
    }
  ],
  "agent": "validator"
}
```

## File Structure

```
lib/prompts/
├── researcher/
│   ├── v1.0.0.ts
│   ├── v1.1.0.ts
│   └── v1.2.0.ts
├── validator/
│   ├── v1.0.0.ts
│   └── v1.1.0.ts
└── gap-filler/
    └── v1.0.0.ts
```

Each version file exports a `PromptDefinition` with:
- Version metadata
- Status (stable/beta/experimental/deprecated)
- Content
- Dependencies

## Best Practices

1. **Gradual Rollouts**: Start with 10% of traffic on new version
2. **Version Naming**: Use semantic versioning (major.minor.patch)
3. **Status Management**: Mark versions appropriately (stable/beta/experimental)
4. **Testing**: Always test new versions with `/api/test/simulate` before production
5. **Documentation**: Include changelog in version metadata

