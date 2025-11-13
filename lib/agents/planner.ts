/**
 * Planner Agent
 * 
 * Asks targeted clarification questions with options before research begins.
 * Only asks questions when critical information is missing.
 */

import { BaseAgentImpl } from './base'
import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
} from '@/lib/types/agents'
import { loadPlannerPrompt } from '@/lib/prompts/planner'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'

export class PlannerAgent extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>) {
    const defaultConfig: AgentConfig = {
      role: 'planner',
      name: 'Planner Agent',
      temperature: 0.7,
      maxTokens: 1000, // Longer for execution plans
      ...config,
    }

    // Planner can call other agents, so it may need agent chaining capabilities
    // But it doesn't need direct tool access - it plans, doesn't execute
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
   * Process a message and generate a response
   */
  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    // Add message to history
    this.conversationHistory.push(message)

    // Load the prompt
    const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
    const prompt = await loadPlannerPrompt(promptVersion)

    // Build message array
    const aiMessages = [
      {
        role: 'system' as const,
        content: prompt.content,
      },
      ...this.convertMessagesToAIFormat(this.conversationHistory),
    ]

    // Generate response
    const result = await streamText({
      model: openai('gpt-4o'),
      messages: aiMessages,
      temperature: this.config.temperature || 0.7,
      maxTokens: this.config.maxTokens || 500,
    })

    // For non-streaming, we need to get the full text
    const text = await result.text

    return {
      content: text,
      metadata: {
        agent: 'planner',
        version: promptVersion,
      },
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
      // Load the prompt
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadPlannerPrompt(promptVersion)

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

      // Generate streaming response with function-style tools (none for planner by default)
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
        maxTokens: this.config.maxTokens || 500,
      })

      // Return the streamable response
      return result.toUIMessageStreamResponse()
    } catch (error) {
      console.error('Error in PlannerAgent streamMessage:', error)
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

