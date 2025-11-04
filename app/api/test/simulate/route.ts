import { NextRequest, NextResponse } from 'next/server'
import type {
  TestSimulateRequest,
  TestSimulateResponse,
} from '@/lib/types/api'
import { createAgent } from '@/lib/agents'
import { extractVersionSelector, createVersionContext } from '@/lib/prompts/selector'
import { z } from 'zod'

const simulateRequestSchema = z.object({
  promptVersion: z.string().optional(),
  promptVersions: z.array(z.string()).optional(),
  scenarios: z.array(
    z.object({
      name: z.string(),
      messages: z.array(
        z.object({
          role: z.enum(['user', 'assistant', 'system']),
          content: z.string(),
        })
      ),
    })
  ),
  agent: z.enum(['researcher', 'validator', 'gap-filler']).optional(),
})

/**
 * POST /api/test/simulate
 * Simulate conversations with specific prompts for AI QA testing
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = simulateRequestSchema.parse(body)

    const context = createVersionContext(request)
    const selector = extractVersionSelector(context)

    // Use provided versions or default selector
    const versionsToTest = validated.promptVersions || 
      (validated.promptVersion ? [validated.promptVersion] : 
      (selector.version ? [selector.version] : ['1.0.0']))

    const agentRole = validated.agent || 'researcher'
    const results: TestSimulateResponse['results'] = []

    for (const scenario of validated.scenarios) {
      for (const version of versionsToTest) {
        try {
          // Create agent with specific version
          const agent = createAgent(agentRole, { version })

          // Process the scenario
          const lastMessage = scenario.messages[scenario.messages.length - 1]
          const agentMessage = {
            role: lastMessage.role,
            content: lastMessage.content,
          }

          const startTime = Date.now()
          const response = await agent.processMessage(agentMessage, {})
          const responseTime = Date.now() - startTime

          results.push({
            scenario: scenario.name,
            promptVersion: version,
            response: response.content,
            metrics: {
              responseTime,
              // Token usage would be tracked by the AI SDK in a real implementation
            },
          })
        } catch (error) {
          results.push({
            scenario: scenario.name,
            promptVersion: version,
            response: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            metrics: {
              responseTime: 0,
            },
          })
        }
      }
    }

    return NextResponse.json({ results })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error in simulation:', error)
    return NextResponse.json(
      { error: 'Failed to simulate conversation' },
      { status: 500 }
    )
  }
}

