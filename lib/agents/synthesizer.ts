/**
 * Synthesizer Agent
 * 
 * Combines findings from multiple agents and validates quality.
 */

import { BaseAgentImpl } from './base'
import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
} from '@/lib/types/agents'
import { loadSynthesizerPrompt } from '@/lib/prompts/synthesizer'
import { getToolsByCategory } from '@/lib/tools'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'

export class SynthesizerAgent extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>) {
    const defaultConfig: AgentConfig = {
      role: 'synthesizer',
      name: 'Synthesizer Agent',
      temperature: 0.7,
      maxTokens: 2500, // Longer for comprehensive synthesis
      ...config,
    }

    // Get validation tools for quality checking
    const validationTools = getToolsByCategory('validation')

    const tools = validationTools.map((tool) => ({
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
   * Process a message and synthesize findings
   */
  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    try {
      // Load the prompt version
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadSynthesizerPrompt(promptVersion)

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

      // Create function-style tool schemas for provider compatibility
      const functionTools = this.createFunctionToolSchemas(this.tools, {
        conversationLength: this.conversationHistory.length,
        agentRole: this.config.role,
        metadata: context.metadata,
      })

      // Use AI SDK streamText with tool calling
      const result = await streamText({
        model: openai('gpt-4o'),
        messages,
        tools: functionTools.length > 0 ? functionTools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2500,
        maxToolRoundtrips: 5, // Allow validation tool calls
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
          agent: 'synthesizer',
          version: promptVersion,
          phase: 'synthesize',
          toolsUsed: toolCalls.map((tc) => tc.name),
        },
      }
    } catch (error) {
      console.error('Error in SynthesizerAgent processMessage:', error)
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
      const prompt = await loadSynthesizerPrompt(promptVersion)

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

      // Create tool definitions with dynamic availability
      const toolsObj = this.createToolLoopAgentTools(this.tools, {
        conversationLength: agentMessages.length,
        agentRole: this.config.role,
        metadata: context.metadata,
      })
      
      // Use tools directly - streamText accepts tool() objects
      const tools = toolsObj
      
      console.log('[SERVER] Starting synthesizer agent with', Object.keys(tools).length, 'tools using streamText with maxToolRoundtrips')

      // Use streamText with maxToolRoundtrips for automatic tool loop continuation
      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        tools: Object.keys(tools).length > 0 ? tools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2500,
        maxToolRoundtrips: 5, // Allow up to 5 steps for synthesis
      })

      // Return the streamable response
      return result.toUIMessageStreamResponse()
    } catch (error) {
      console.error('Error in SynthesizerAgent streamMessage:', error)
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

