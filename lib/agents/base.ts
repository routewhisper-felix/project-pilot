/**
 * Base agent interface and implementation
 */

import type {
  AgentConfig,
  AgentContext,
  AgentMessage,
  AgentResponse,
  AgentTool,
  ToolCall,
  ToolResult,
} from '@/lib/types/agents'
import { getTool } from '@/lib/tools'
import type { ToolExecutionResult } from '@/lib/types/tools'

export interface BaseAgent {
  config: AgentConfig
  tools: AgentTool[]

  /**
   * Process a message and generate a response
   */
  processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse>

  /**
   * Stream a message with SSE support for real-time UI updates
   * Returns a Response that can be streamed to the frontend
   */
  streamMessage(
    messages: Array<{ role: string; content: string }>,
    context: AgentContext
  ): Promise<Response>

  /**
   * Execute tool calls
   */
  executeTools(toolCalls: ToolCall[]): Promise<ToolResult[]>
}

/**
 * Base agent implementation
 */
export abstract class BaseAgentImpl implements BaseAgent {
  constructor(
    public config: AgentConfig,
    public tools: AgentTool[] = []
  ) {}

  /**
   * Execute tool calls and return results
   */
  async executeTools(toolCalls: ToolCall[]): Promise<ToolResult[]> {
    const results: ToolResult[] = []

    for (const toolCall of toolCalls) {
      try {
        const tool = getTool(toolCall.name)
        if (!tool) {
          results.push({
            toolCallId: toolCall.id,
            result: null,
            error: `Tool ${toolCall.name} not found`,
          })
          continue
        }

        const executionResult = await tool.execute(toolCall.arguments)
        results.push({
          toolCallId: toolCall.id,
          result: executionResult.data,
          error: executionResult.error,
        })
      } catch (error) {
        results.push({
          toolCallId: toolCall.id,
          result: null,
          error:
            error instanceof Error ? error.message : 'Unknown error occurred',
        })
      }
    }

    return results
  }

  /**
   * Process a message - must be implemented by subclasses
   */
  abstract processMessage(
    message: AgentMessage,
    context: AgentContext
  ): Promise<AgentResponse>

  /**
   * Stream a message - must be implemented by subclasses
   * Default implementation throws an error
   */
  async streamMessage(
    messages: Array<{ role: string; content: string }>,
    context: AgentContext
  ): Promise<Response> {
    throw new Error('streamMessage not implemented')
  }

  /**
   * Get available tools as schemas
   */
  getToolSchemas() {
    return this.tools.map((tool) => ({
      type: 'function' as const,
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }))
  }
}

