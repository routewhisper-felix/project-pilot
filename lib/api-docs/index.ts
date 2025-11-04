/**
 * API Documentation Generator
 * 
 * Provides programmatic access to API documentation for AI QA systems
 */

export interface EndpointDocumentation {
  path: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  description: string
  parameters?: Array<{
    name: string
    type: string
    location: 'query' | 'body' | 'header' | 'path'
    required: boolean
    description: string
  }>
  requestBody?: {
    schema: Record<string, unknown>
    description: string
  }
  responses: Array<{
    status: number
    description: string
    schema?: Record<string, unknown>
  }>
  examples?: Array<{
    name: string
    request: Record<string, unknown>
    response: Record<string, unknown>
  }>
}

export interface AgentDocumentation {
  name: string
  role: string
  description: string
  capabilities: string[]
  tools: Array<{
    name: string
    description: string
    category: string
  }>
  promptVersions: string[]
}

export interface ToolDocumentation {
  name: string
  description: string
  category: string
  parameters: Record<string, unknown>
  returns: string
  examples: Array<{
    input: Record<string, unknown>
    output: unknown
  }>
}

/**
 * API endpoints documentation
 */
export const endpoints: EndpointDocumentation[] = [
  {
    path: '/api/chat',
    method: 'POST',
    description: 'Enhanced chat endpoint with agent routing and version selection',
    parameters: [
      {
        name: 'agent',
        type: 'string',
        location: 'query',
        required: false,
        description: 'Agent to use: researcher, validator, or gap-filler',
      },
      {
        name: 'promptVersion',
        type: 'string',
        location: 'query',
        required: false,
        description: 'Specific prompt version to use (e.g., 1.2.3)',
      },
      {
        name: 'promptVersions',
        type: 'string',
        location: 'query',
        required: false,
        description: 'Comma-separated versions for comparison (e.g., 1.2.3,1.3.0)',
      },
      {
        name: 'X-Prompt-Version',
        type: 'string',
        location: 'header',
        required: false,
        description: 'Prompt version via header',
      },
    ],
    requestBody: {
      schema: {
        messages: 'Array<{role: string, content: string}>',
        agent: 'string (optional)',
        promptVersion: 'string (optional)',
        promptVersions: 'string[] (optional)',
        context: 'object (optional)',
      },
      description: 'Chat messages and optional configuration',
    },
    responses: [
      {
        status: 200,
        description: 'Successful response',
        schema: {
          content: 'string',
          agent: 'string (optional)',
          promptVersion: 'string (optional)',
          metadata: 'object (optional)',
        },
      },
      {
        status: 400,
        description: 'Invalid request',
      },
      {
        status: 500,
        description: 'Server error',
      },
    ],
    examples: [
      {
        name: 'Basic chat with agent',
        request: {
          messages: [{ role: 'user', content: 'Research competitors for SaaS' }],
          agent: 'researcher',
        },
        response: {
          content: '[Researcher Agent] Processing: Research competitors...',
          agent: 'researcher',
          promptVersion: '1.0.0',
        },
      },
      {
        name: 'Chat with specific version',
        request: {
          messages: [{ role: 'user', content: 'Validate this content' }],
          agent: 'validator',
          promptVersion: '1.0.0',
        },
        response: {
          content: '[Validator Agent] Validating: Validate this content',
          agent: 'validator',
          promptVersion: '1.0.0',
        },
      },
    ],
  },
  {
    path: '/api/prompts',
    method: 'GET',
    description: 'List available prompts',
    parameters: [
      {
        name: 'category',
        type: 'string',
        location: 'query',
        required: false,
        description: 'Filter by category (researcher, validator, gap-filler)',
      },
      {
        name: 'status',
        type: 'string',
        location: 'query',
        required: false,
        description: 'Filter by status (stable, beta, experimental)',
      },
    ],
    responses: [
      {
        status: 200,
        description: 'List of prompts',
        schema: {
          prompts: 'Array<{id, name, category, versions, latestStable}>',
        },
      },
    ],
  },
  {
    path: '/api/prompts',
    method: 'POST',
    description: 'Get a specific prompt with version selection',
    requestBody: {
      schema: {
        category: 'string',
        name: 'string',
        selector: 'object (optional)',
      },
      description: 'Prompt category and name',
    },
    responses: [
      {
        status: 200,
        description: 'Prompt details',
      },
      {
        status: 404,
        description: 'Prompt not found',
      },
    ],
  },
  {
    path: '/api/test/simulate',
    method: 'POST',
    description: 'Simulate conversations with specific prompts for AI QA testing',
    requestBody: {
      schema: {
        promptVersion: 'string (optional)',
        promptVersions: 'string[] (optional)',
        scenarios: 'Array<{name, messages}>',
        agent: 'string (optional)',
      },
      description: 'Test scenarios and prompt versions',
    },
    responses: [
      {
        status: 200,
        description: 'Simulation results',
        schema: {
          results: 'Array<{scenario, promptVersion, response, metrics}>',
        },
      },
    ],
  },
  {
    path: '/api/test/compare',
    method: 'POST',
    description: 'Compare multiple prompt versions side-by-side',
    requestBody: {
      schema: {
        promptVersions: 'string[]',
        scenarios: 'Array<{name, messages}>',
        agent: 'string (optional)',
      },
      description: 'Versions to compare and test scenarios',
    },
    responses: [
      {
        status: 200,
        description: 'Comparison results',
        schema: {
          comparison: 'Array<{scenario, versions}>',
        },
      },
    ],
  },
]

/**
 * Get all endpoints
 */
export function getEndpoints(): EndpointDocumentation[] {
  return endpoints
}

/**
 * Get endpoint by path and method
 */
export function getEndpoint(
  path: string,
  method: string
): EndpointDocumentation | undefined {
  return endpoints.find(
    (endpoint) => endpoint.path === path && endpoint.method === method
  )
}

/**
 * Generate OpenAPI-like schema (simplified)
 */
export function generateOpenAPISchema() {
  return {
    openapi: '3.0.0',
    info: {
      title: 'ProjectPilot AI Architecture API',
      version: '1.0.0',
      description: 'API for prompt management, agents, and testing',
    },
    paths: endpoints.reduce((acc, endpoint) => {
      const path = endpoint.path
      if (!acc[path]) {
        acc[path] = {}
      }
      acc[path][endpoint.method.toLowerCase()] = {
        summary: endpoint.description,
        parameters: endpoint.parameters,
        requestBody: endpoint.requestBody,
        responses: endpoint.responses.reduce((res, r) => {
          res[r.status] = { description: r.description, schema: r.schema }
          return res
        }, {} as Record<string, unknown>),
      }
      return acc
    }, {} as Record<string, unknown>),
  }
}

