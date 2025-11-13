/**
 * Dynamic Product Researcher Agent
 * 
 * Researches competitive analysis, target market data, and channel performance
 * Collects and organizes business information through structured conversation
 */

import { openai } from '@ai-sdk/openai'
import { streamText, tool } from 'ai'
import { z } from 'zod'
import { BaseAgentImpl } from './base'
import type { AgentConfig, AgentContext, AgentMessage, AgentResponse } from '@/lib/types/agents'
import { loadResearcherPrompt } from '@/lib/prompts/researcher'
import { getToolsByCategory } from '@/lib/tools'

export class DynamicProductResearcher extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>, initialHistory?: AgentMessage[]) {
    const defaultConfig: AgentConfig = {
      role: 'researcher',
      name: 'Dynamic Product Researcher',
      temperature: 0.7,
      maxTokens: 1500, // Optimized for faster responses
      ...config,
    }

    // Get all available tools (research, validation, content)
    const researchTools = getToolsByCategory('research')
    const validationTools = getToolsByCategory('validation')
    const contentTools = getToolsByCategory('content')
    const allTools = [...researchTools, ...validationTools, ...contentTools]
    
    const tools = allTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
      execute: tool.execute,
    }))

    super(defaultConfig, tools)

    // Initialize conversation history if provided
    if (initialHistory) {
      this.conversationHistory = [...initialHistory]
    }
  }


  /**
   * Convert messages to AI SDK format
   */
  private convertMessagesToAIFormat(messages: AgentMessage[]) {
    return messages.map((msg) => {
      if (msg.role === 'tool' && msg.toolCallId) {
        return {
          role: 'tool' as const,
          content: msg.content,
          toolCallId: msg.toolCallId,
        }
      }
      return {
        role: msg.role as 'system' | 'user' | 'assistant',
        content: msg.content,
      }
    })
  }

  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    try {
      // Load the prompt version
      const promptVersion = this.config.version || '1.0.0'
      const prompt = await loadResearcherPrompt(
        promptVersion as '1.0.0'
      )

      // Restore conversation history from context if provided
      // This allows maintaining state across requests in a stateless system
      if (context.metadata?.conversationHistory) {
        const history = context.metadata.conversationHistory as AgentMessage[]
        this.conversationHistory = [...history]
      }

      // Add user message to conversation history
      this.conversationHistory.push(message)

      // Build message array with system prompt and conversation history
      const messages = [
        {
          role: 'system' as const,
          content: prompt.content,
        },
        ...this.convertMessagesToAIFormat(this.conversationHistory),
      ]

      // Create tool definitions
      const tools = this.createToolDefinitions()

      // Use AI SDK streamText with tool calling
      // The AI SDK automatically handles tool execution and feeds results back
      const result = await streamText({
        model: openai('gpt-4o-mini'),
        messages,
        tools,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2000,
      })

      // Collect the full text response
      let fullContent = ''
      const toolCalls: Array<{
        id: string
        name: string
        arguments: Record<string, unknown>
      }> = []

      // Stream the text content
      for await (const chunk of result.textStream) {
        fullContent += chunk
      }

      // Collect tool calls if any were made
      // Note: The AI SDK handles tool execution automatically
      // We collect tool call info for metadata
      if (result.toolCalls) {
        for await (const toolCall of result.toolCalls) {
          toolCalls.push({
            id: toolCall.toolCallId,
            name: toolCall.toolName,
            arguments: toolCall.args,
          })
        }
      }

      // Add assistant response to conversation history
      // Tool results are automatically included in the response by the AI SDK
      this.conversationHistory.push({
        role: 'assistant',
        content: fullContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      })

      return {
        content: fullContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        metadata: {
          agent: this.config.name,
          role: this.config.role,
          promptVersion,
          ...context.metadata,
        },
      }
    } catch (error) {
      console.error('Error in DynamicProductResearcher:', error)
      return {
        content: `I encountered an error while processing your message. Please try again. ${error instanceof Error ? error.message : 'Unknown error'}`,
        metadata: {
          agent: this.config.name,
          role: this.config.role,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      }
    }
  }

  /**
   * Reset conversation history
   */
  resetConversation(): void {
    this.conversationHistory = []
  }

  /**
   * Get conversation history
   */
  getConversationHistory(): AgentMessage[] {
    return [...this.conversationHistory]
  }

  /**
   * Stream a message with SSE support for real-time UI updates
   * This provides better UX by streaming text chunks, tool calls, and metadata
   */
  async streamMessage(
    messages: Array<{ role: string; content: string }>,
    context: AgentContext
  ): Promise<Response> {
    try {
      // Load the prompt version
      const promptVersion = this.config.version || '1.0.0'
      const prompt = await loadResearcherPrompt(
        promptVersion as '1.0.0'
      )

      // Convert incoming messages to agent format
      const agentMessages = messages
        .filter((msg) => msg.role !== 'system')
        .map((msg) => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
        }))

      // Restore conversation history from context if provided
      if (context.metadata?.conversationHistory) {
        const history = context.metadata.conversationHistory as AgentMessage[]
        this.conversationHistory = [...history]
      } else if (agentMessages.length > 1) {
        // If no history in context but we have multiple messages,
        // reconstruct history from the messages array (excluding the last one)
        this.conversationHistory = agentMessages.slice(0, -1).map((msg) => ({
          role: msg.role,
          content: msg.content,
        }))
      }

      // Build message array with system prompt and conversation history
      const aiMessages = [
        {
          role: 'system' as const,
          content: prompt.content,
        },
        ...this.convertMessagesToAIFormat(this.conversationHistory),
        // Add the last message (current user message)
        {
          role: agentMessages[agentMessages.length - 1].role as 'user' | 'assistant',
          content: agentMessages[agentMessages.length - 1].content,
        },
      ]

      // TEMP isolation: single tool using ai.tool() with Zod schema (SDK-native conversion)
      const zodCompetitiveAnalysis = z.object({
        competitors: z.array(z.string()).describe('List of competitor names or brands'),
        focus: z.enum(['offerings', 'messaging', 'sentiment', 'all']).default('all').describe('What aspect to focus on'),
      })
      // TEMP: Disable tools entirely to validate baseline streaming
      console.log('[SERVER] TEMP: Sending no tools to validate baseline streaming')

      // Use streamText with maxToolRoundtrips for automatic tool loop continuation
      // This handles the Text → Tools → Text → Tools → ... loop automatically

      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        tools: undefined,
        temperature: this.config.temperature || 0.8,
        maxTokens: this.config.maxTokens || 1500,
        maxToolRoundtrips: 10, // Allow up to 10 steps for thorough research (THINK → PLAN → EXECUTE)
      })
      
      console.log('[SERVER] streamText created, returning toDataStreamResponse()')
      
      // Return the streamable response
      // streamText automatically handles the tool loop continuation
      // Use toUIMessageStreamResponse for useChat compatibility
      const response = result.toUIMessageStreamResponse()
      console.log('[SERVER] Response created, headers:', Object.fromEntries(response.headers.entries()))
      return response
    } catch (error) {
      console.error('Error in DynamicProductResearcher streamMessage:', error)
      // Return error response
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
}

