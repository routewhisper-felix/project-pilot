/**
 * Thinker Agent
 * 
 * Analyzes user requests deeply to understand implicit needs and identify information gaps.
 * First phase of the THINK → PLAN → EXECUTE workflow.
 */

import { BaseAgentImpl } from './base'
import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
} from '@/lib/types/agents'
import { loadThinkerPrompt } from '@/lib/prompts/thinker'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'

export class ThinkerAgent extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>) {
    const defaultConfig: AgentConfig = {
      role: 'thinker',
      name: 'Thinker Agent',
      temperature: 0.7, // Moderate temperature for analytical thinking
      maxTokens: 1000, // Concise analysis
      ...config,
    }

    // Thinker doesn't need tools - just analyzes
    super(defaultConfig, [])
  }

  /**
   * Convert agent messages to AI SDK format
   */
  private convertMessagesToAIFormat(
    messages: AgentMessage[]
  ): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
    return messages.map((msg) => ({
      role: msg.role as 'system' | 'user' | 'assistant',
      content: msg.content,
    }))
  }

  /**
   * Process a message and generate analysis
   */
  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    try {
      // Load the prompt version
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadThinkerPrompt(promptVersion)

      // Restore conversation history from context if provided
      if (context.metadata?.conversationHistory) {
        const history = context.metadata.conversationHistory as AgentMessage[]
        this.conversationHistory = [...history]
      }

      // Add user message to conversation history
      this.conversationHistory.push(message)

      // Build message array with system prompt and conversation history
      const aiMessages = [
        {
          role: 'system' as const,
          content: prompt.content,
        },
        ...this.convertMessagesToAIFormat(this.conversationHistory),
      ]

      // Generate analysis
      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 1000,
      })

      // Collect the full text response
      let fullContent = ''
      for await (const chunk of result.textStream) {
        fullContent += chunk
      }

      // Add assistant response to conversation history
      this.conversationHistory.push({
        role: 'assistant',
        content: fullContent,
      })

      return {
        content: fullContent,
        metadata: {
          agent: 'thinker',
          version: promptVersion,
          phase: 'think',
        },
      }
    } catch (error) {
      console.error('Error in ThinkerAgent processMessage:', error)
      throw error
    }
  }

  /**
   * Stream a message with SSE support
   */
  async streamMessage(
    messages: Array<{ role: string; content: string }>,
    context: AgentContext
  ): Promise<Response> {
    try {
      // Load the prompt version
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadThinkerPrompt(promptVersion)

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
        // Reconstruct history from messages array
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

      // Generate streaming response with function-style tools (none for thinker by default)
      const functionTools = this.createFunctionToolSchemas(this.tools, {
        conversationLength: this.conversationHistory.length,
        agentRole: this.config.role,
        metadata: context.metadata,
      })
      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        tools: functionTools.length > 0 ? functionTools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 1000,
      })

      // Return the streamable response
      return result.toUIMessageStreamResponse()
    } catch (error) {
      console.error('Error in ThinkerAgent streamMessage:', error)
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

  /**
   * Get conversation history
   */
  getConversationHistory(): AgentMessage[] {
    return [...this.conversationHistory]
  }
}

