import { NextRequest, NextResponse } from 'next/server'
import type {
  TestCompareRequest,
  TestCompareResponse,
} from '@/lib/types/api'
import { createAgent } from '@/lib/agents'
import { z } from 'zod'

const compareRequestSchema = z.object({
  promptVersions: z.array(z.string()).min(2),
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
 * POST /api/test/compare
 * Compare multiple prompt versions side-by-side
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = compareRequestSchema.parse(body)

    const agentRole = validated.agent || 'researcher'
    const comparison: TestCompareResponse['comparison'] = []

    for (const scenario of validated.scenarios) {
      const versionResults: TestCompareResponse['comparison'][0]['versions'] = []

      for (const version of validated.promptVersions) {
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

          versionResults.push({
            version,
            response: response.content,
            metrics: {
              responseTime,
            },
          })
        } catch (error) {
          versionResults.push({
            version,
            response: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            metrics: {
              responseTime: 0,
            },
          })
        }
      }

      comparison.push({
        scenario: scenario.name,
        versions: versionResults,
      })
    }

    return NextResponse.json({ comparison })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error in comparison:', error)
    return NextResponse.json(
      { error: 'Failed to compare versions' },
      { status: 500 }
    )
  }
}

