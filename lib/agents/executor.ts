/**
 * Executor Agent
 * 
 * Executes planned tool sequences and calls specialized agents as needed.
 * Third phase of the THINK → PLAN → EXECUTE workflow.
 */

import { BaseAgentImpl } from './base'
import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
} from '@/lib/types/agents'
import { loadExecutorPrompt } from '@/lib/prompts/executor'
import { getToolsByCategory } from '@/lib/tools'
import { openai } from '@ai-sdk/openai'
import { streamText } from 'ai'

export class ExecutorAgent extends BaseAgentImpl {
  private conversationHistory: AgentMessage[] = []

  constructor(config?: Partial<AgentConfig>) {
    const defaultConfig: AgentConfig = {
      role: 'executor',
      name: 'Executor Agent',
      temperature: 0.7,
      maxTokens: 2000,
      ...config,
    }

    // Get all research and validation tools for execution
    const researchTools = getToolsByCategory('research')
    const validationTools = getToolsByCategory('validation')
    const allTools = [...researchTools, ...validationTools]

    const tools = allTools.map((tool) => ({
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
   * Process a message and execute research plan
   */
  async processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse> {
    try {
      // Load the prompt version
      const promptVersion = (this.config.version || '1.0.0') as '1.0.0'
      const prompt = await loadExecutorPrompt(promptVersion)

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
      const tools = this.getToolSchemas().map((schema) => ({
        type: 'function' as const,
        function: schema.function,
      }))

      // Use AI SDK streamText with tool calling
      const result = await streamText({
        model: openai('gpt-4o'),
        messages,
        tools: tools.length > 0 ? tools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2000,
        maxToolRoundtrips: 10, // Allow extensive tool execution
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
        toolResults.forEach((result, index) => {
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
          agent: 'executor',
          version: promptVersion,
          phase: 'execute',
          toolsUsed: toolCalls.map((tc) => tc.name),
        },
      }
    } catch (error) {
      console.error('Error in ExecutorAgent processMessage:', error)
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
      const prompt = await loadExecutorPrompt(promptVersion)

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
      
      console.log('[SERVER] Starting executor agent with', functionTools.length, 'tools using streamText with maxToolRoundtrips')

      // Use streamText with maxToolRoundtrips for automatic tool loop continuation
      const result = await streamText({
        model: openai('gpt-4o'),
        messages: aiMessages,
        tools: functionTools.length > 0 ? functionTools : undefined,
        temperature: this.config.temperature || 0.7,
        maxTokens: this.config.maxTokens || 2000,
        maxToolRoundtrips: 10, // Allow up to 10 steps for tool execution
      })

      // Return the streamable response
      return result.toUIMessageStreamResponse()
    } catch (error) {
      console.error('Error in ExecutorAgent streamMessage:', error)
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

