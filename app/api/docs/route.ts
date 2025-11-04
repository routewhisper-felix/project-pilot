import { NextResponse } from 'next/server'
import { getEndpoints, generateOpenAPISchema } from '@/lib/api-docs'
import { getAgentDocumentation } from '@/lib/api-docs/agents'
import { getToolDocumentation } from '@/lib/api-docs/tools'

/**
 * GET /api/docs
 * Get comprehensive API documentation
 */
export async function GET() {
  const documentation = {
    version: '1.0.0',
    endpoints: getEndpoints(),
    agents: getAgentDocumentation(),
    tools: getToolDocumentation(),
    openapi: generateOpenAPISchema(),
  }

  return NextResponse.json(documentation)
}

