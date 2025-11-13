/**
 * Competitive Analysis Agent
 * 
 * Specialized agent focused on competitor research and analysis.
 */

import { BaseAgentImpl } from './base'
import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
} from '@/lib/types/agents'
import { loadCompetitiveAnalysisPrompt } from '@/lib/prompts/competitive-analysis'
import { getToolsByCategory } from '@/lib/tools'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'

export class CompetitiveAnalysisAgent extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>) {
    const defaultConfig: AgentConfig = {
      role: 'competitive-analysis',
      name: 'Competitive Analysis Agent',
      temperature: 0.7,
      maxTokens: 2000,
      ...config,
    }

    // Get research tools focused on competitive analysis
    const researchTools = getToolsByCategory('research')
    // Filter to competitive analysis tools
    const competitiveTools = researchTools.filter(
      (tool) => tool.name === 'competitive_analysis' || tool.name === 'web_scraper'
    )

    const tools = competitiveTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
      execute: tool.execute,
    }))

    super(defaultConfig, tools)
  }

  /**
   * Convert agent messages to AI SDK format
   */
  private convertMessagesToAIFormat(
    messages: AgentMessage[]
  ): Array<{ role: 'system' | 'user' | 'assistant' | 'tool'; content: string; toolCallId?: string }> {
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


  /**
   * Process a message and conduct competitive analysis
   */
  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    try {
      // Load the prompt version
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadCompetitiveAnalysisPrompt(promptVersion)

      // Restore conversation history from context if provided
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
      const result = await streamText({
        model: openai('gpt-4o'),
        messages,
        tools,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2000,
        maxToolRoundtrips: 8, // Allow multiple competitor research calls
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
      if (result.toolCalls) {
        for await (const toolCall of result.toolCalls) {
          toolCalls.push({
            id: toolCall.toolCallId,
            name: toolCall.toolName,
            arguments: toolCall.args,
          })
        }
      }

      // Execute tools if any were called
      if (toolCalls.length > 0) {
        const toolResults = await this.executeTools(toolCalls)
        
        // Add tool results to conversation history
        toolResults.forEach((result) => {
          this.conversationHistory.push({
            role: 'tool',
            content: JSON.stringify(result.result),
            toolCallId: result.toolCallId,
          })
        })
      }

      // Add assistant response to conversation history
      this.conversationHistory.push({
        role: 'assistant',
        content: fullContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      })

      return {
        content: fullContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        metadata: {
          agent: 'competitive-analysis',
          version: promptVersion,
          toolsUsed: toolCalls.map((tc) => tc.name),
        },
      }
    } catch (error) {
      console.error('Error in CompetitiveAnalysisAgent processMessage:', error)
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
      const prompt = await loadCompetitiveAnalysisPrompt(promptVersion)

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

      // Create function-style tool schemas for provider compatibility
      const functionTools = this.createFunctionToolSchemas(this.tools, {
        conversationLength: agentMessages.length,
        agentRole: this.config.role,
        metadata: context.metadata,
      })
      
      console.log('[SERVER] Starting competitive-analysis agent with', functionTools.length, 'tools using streamText with maxToolRoundtrips')

      // Use streamText with maxToolRoundtrips for automatic tool loop continuation
      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        tools: functionTools.length > 0 ? functionTools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2000,
        maxToolRoundtrips: 8, // Allow up to 8 steps for competitive analysis
      })

      // Return the streamable response
      return result.toUIMessageStreamResponse()
    } catch (error) {
      console.error('Error in CompetitiveAnalysisAgent streamMessage:', error)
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

