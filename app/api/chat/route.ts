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
/**
 * Normalize messages to a consistent format for agent processing
 * Handles both legacy format (content) and new format (text/parts)
 */
function normalizeMessages(
  messages: ChatRequest['messages']
): Array<{ role: string; content: string }> {
  return messages.map((msg) => {
    const msgAny = msg as any
    let content = ''
    
    // Check for v6 parts format
    if (msgAny.parts && Array.isArray(msgAny.parts)) {
      const textParts = msgAny.parts.filter((p: any) => p.type === 'text')
      content = textParts.map((p: any) => p.text || '').join('')
    }
    // Check for text property (new format)
    else if (msgAny.text) {
      content = msgAny.text
    }
    // Fallback to content (legacy format)
    else if (msgAny.content) {
      content = msgAny.content
    }
    
    return {
      role: msg.role,
      content,
    }
  })
}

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

    // Normalize messages to consistent format
    const normalizedMessages = normalizeMessages(messages)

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
    const agentToUse = agent || determineAgent(normalizedMessages, context)
    
    console.log('[SERVER] Using agent:', agentToUse)

    // If agent is specified or determined, use agent-based processing with streaming
    if (agentToUse) {
      const agentInstance = createAgent(agentToUse, {
        version: selector.version,
      })
      
      const stream = await agentInstance.streamMessage(normalizedMessages, {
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

    // Convert normalized messages to AI SDK format for streamText
    const aiMessages = normalizedMessages.map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content,
    }))

    const result = await streamText({
      model: openai('gpt-4o'),
      messages: aiMessages,
      temperature: 0.8, // Higher temperature for more natural, varied responses
      // Tool calling would be enabled here if tools are available
    })

    return result.toUIMessageStreamResponse()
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
