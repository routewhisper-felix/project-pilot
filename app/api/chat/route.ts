import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'
import { createAgent } from '@/lib/agents'
import { extractVersionSelector, createVersionContext } from '@/lib/prompts/selector'
import type { ChatRequest } from '@/lib/types/api'
import { initializeTools } from '@/lib/tools/init'
import { determineAgent } from '@/lib/agents/orchestrator'

// Initialize tools on module load (server-side only)
if (typeof window === 'undefined') {
  initializeTools()
}

/**
 * Enhanced chat endpoint with agent routing and version selection
 * 
 * Supports:
 * - Agent selection via query param or body: ?agent=researcher
 * - Version selection via query param: ?promptVersion=1.2.3
 * - Multiple versions for comparison: ?promptVersions=1.2.3,1.3.0
 * - Version selection via header: X-Prompt-Version: 1.2.3
 */
export async function POST(req: Request) {
  try {
    const body: ChatRequest = await req.json()
    const { messages, agent, promptVersion, promptVersions, context } = body

    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages are required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Extract version selector from request
    const versionContext = createVersionContext(req)
    const selector = extractVersionSelector(versionContext)

    // Override with body parameters if provided
    if (promptVersion) {
      selector.version = promptVersion
    }
    if (promptVersions) {
      selector.versions = promptVersions
    }

    // Determine which agent to use (or use specified agent)
    const agentToUse = agent || determineAgent(messages, context)

    // If agent is specified or determined, use agent-based processing with streaming
    if (agentToUse) {
      const agentInstance = createAgent(agentToUse, {
        version: selector.version,
      })

      // Get streaming response from agent
      // This uses SSE to stream text, tool calls, and metadata to frontend
      const stream = await agentInstance.streamMessage(messages, {
        sessionId: context?.sessionId as string,
        userId: context?.userId as string,
        workspaceId: context?.workspaceId as string,
        metadata: context,
      })

      return stream
    }

    // Default: use streaming AI with version-aware prompt loading
    // In a full implementation, this would load the prompt version
    // and inject it as a system message
    // Using gpt-4o for better conversational quality

    const result = await streamText({
      model: openai('gpt-4o'),
      messages,
      temperature: 0.8, // Higher temperature for more natural, varied responses
      // Tool calling would be enabled here if tools are available
    })

    return result.toDataStreamResponse()
  } catch (error) {
    console.error('Chat API error:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to process chat request' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}
