import { NextRequest } from 'next/server'
import { CompetitiveAnalysisAgent } from '@/lib/agents'
import type { ChatRequest } from '@/lib/types/api'

export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json()
    const { messages, context } = body

    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages are required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    const agent = new CompetitiveAnalysisAgent()

    const stream = await agent.streamMessage(messages, {
      sessionId: context?.sessionId as string,
      userId: context?.userId as string,
      workspaceId: context?.workspaceId as string,
      metadata: context,
    })

    return stream
  } catch (error) {
    console.error('Competitive Analysis agent API error:', error)
    return new Response(
      JSON.stringify({
        error: 'Failed to process message',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

