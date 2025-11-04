import { NextRequest, NextResponse } from 'next/server'
import { ValidatorAgent } from '@/lib/agents'
import { extractVersionSelector, createVersionContext } from '@/lib/prompts/selector'
import type { ChatRequest, ChatResponse } from '@/lib/types/api'

/**
 * POST /api/agents/validator
 * Validator agent endpoint
 */
export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json()
    const { messages, promptVersion, context } = body

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: 'Messages are required' },
        { status: 400 }
      )
    }

    // Extract version selector
    const versionContext = createVersionContext(request)
    const selector = extractVersionSelector(versionContext)

    if (promptVersion) {
      selector.version = promptVersion
    }

    // Create agent
    const agent = new ValidatorAgent({
      version: selector.version,
    })

    // Process the last message
    const lastMessage = messages[messages.length - 1]
    const agentMessage = {
      role: lastMessage.role as 'user' | 'assistant' | 'system',
      content: lastMessage.content,
    }

    const response = await agent.processMessage(agentMessage, {
      sessionId: context?.sessionId as string,
      userId: context?.userId as string,
      workspaceId: context?.workspaceId as string,
      metadata: context,
    })

    const chatResponse: ChatResponse = {
      content: response.content,
      agent: 'validator',
      promptVersion: selector.version,
      metadata: response.metadata,
    }

    return NextResponse.json(chatResponse)
  } catch (error) {
    console.error('Error in validator agent:', error)
    return NextResponse.json(
      { error: 'Failed to process validator request' },
      { status: 500 }
    )
  }
}

