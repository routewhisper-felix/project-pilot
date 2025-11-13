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
  AgentRole,
} from '@/lib/types/agents'
import { getTool, getToolsByCategory } from '@/lib/tools'
import type { ToolExecutionResult } from '@/lib/types/tools'
import { tool } from 'ai'
import type { z } from 'zod'
import { zodToJsonSchema } from 'zod-to-json-schema'

/**
 * Convert Zod schema to JSON Schema
 * This is a simplified converter for common Zod types
 */
function convertZodToJsonSchema(zodSchema: z.ZodSchema): any {
  try {
    const json = zodToJsonSchema(zodSchema, {
      target: 'openApi3',
      $refStrategy: 'none',
      removeAdditionalStrategy: 'strict',
    }) as any
    // Ensure minimal shape
    if (!json || typeof json !== 'object') return null
    if (json.type !== 'object' && json.properties) json.type = 'object'
    if (!json.type) json.type = 'object'
    if (!json.properties) json.properties = {}
    if (!Array.isArray(json.required)) json.required = Object.keys(json.properties)
    if (json.additionalProperties === undefined) json.additionalProperties = false
    return json
  } catch {
    return null
  }
}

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

  /**
   * Call another agent and get its response
   * Enables agent-to-agent communication for multi-agent workflows
   */
  callAgent(
    agentRole: AgentRole,
    message: AgentMessage,
    context?: AgentContext
  ): Promise<AgentResponse>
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

  /**
   * Convert registered tools to ToolLoopAgent format
   * This creates tool definitions compatible with AI SDK v6 ToolLoopAgent
   * @param toolsToUse - Optional array of tools to convert. If not provided, uses all registered tools.
   * @param context - Optional context for dynamic tool availability filtering
   */
  protected createToolLoopAgentTools(
    toolsToUse?: AgentTool[],
    context?: { conversationLength?: number; agentRole?: string; metadata?: Record<string, unknown> }
  ): Record<string, ReturnType<typeof tool>> {
    // If toolsToUse is provided, we need to get the original RegisteredTool objects
    // because AgentTool might have lost schema information
    let allTools: Array<{ name: string; description: string; parameters: any; execute: (args: unknown) => Promise<unknown>; metadata?: any }>
    
    if (toolsToUse && toolsToUse.length > 0) {
      // Get the original RegisteredTool objects by name
      // This ensures we have the proper Zod schemas
      const toolNames = new Set(toolsToUse.map(t => t.name))
      const research = getToolsByCategory('research')
      const validation = getToolsByCategory('validation')
      const content = getToolsByCategory('content')
      const allRegisteredTools = [...research, ...validation, ...content]
      allTools = allRegisteredTools.filter(t => toolNames.has(t.name))
      
      // Debug: Verify we found the tools
      console.log(`[DEBUG] Found ${allTools.length} tools out of ${toolsToUse.length} requested`)
      console.log(`[DEBUG] Requested tools:`, Array.from(toolNames))
      console.log(`[DEBUG] Found tools:`, allTools.map(t => t.name))
    } else {
      // Get all tools by combining categories
      const research = getToolsByCategory('research')
      const validation = getToolsByCategory('validation')
      const content = getToolsByCategory('content')
      allTools = [...research, ...validation, ...content]
    }
    
    // Filter tools based on availability conditions
    const availableTools = allTools.filter((toolDef) => {
      const metadata = (toolDef as any).metadata
      if (!metadata?.availabilityConditions) {
        return true // No conditions, tool is always available
      }
      
      const conditions = metadata.availabilityConditions
      
      // Check minimum conversation length
      if (conditions.minConversationLength && context?.conversationLength !== undefined) {
        if (context.conversationLength < conditions.minConversationLength) {
          return false
        }
      }
      
      // Check required context keys
      if (conditions.requiredContext && context?.metadata) {
        const hasAllRequired = conditions.requiredContext.every(
          (key) => key in context.metadata
        )
        if (!hasAllRequired) {
          return false
        }
      }
      
      // Check allowed agents
      if (conditions.allowedAgents && context?.agentRole) {
        if (!conditions.allowedAgents.includes(context.agentRole)) {
          return false
        }
      }
      
      return true
    })
    
    const toolDefinitions: Record<string, ReturnType<typeof tool>> = {}

    for (const toolDef of availableTools) {
      const metadata = (toolDef as any).metadata
      // Ensure parameters is a valid Zod schema
      if (!toolDef.parameters) {
        console.warn(`[WARN] Tool ${toolDef.name} has no parameters schema, skipping`)
        continue
      }
      
      // Ensure we have a valid Zod schema
      const schema = toolDef.parameters
      
      // Validate schema is a Zod object
      if (!schema || typeof schema !== 'object' || !schema._def) {
        console.error(`[ERROR] Tool ${toolDef.name} has invalid schema:`, typeof schema, schema?.constructor?.name)
        continue
      }
      
      // Check if it's a ZodObject
      if (schema._def?.typeName !== 'ZodObject') {
        console.error(`[ERROR] Tool ${toolDef.name} schema is not a ZodObject, got:`, schema._def?.typeName)
        continue
      }
      
      // Debug: Log schema info for first tool
      if (toolDef.name === 'competitive_analysis') {
        console.log(`[DEBUG] Tool ${toolDef.name} - schema type:`, schema.constructor?.name)
        console.log(`[DEBUG] Tool ${toolDef.name} - schema _def.typeName:`, schema._def?.typeName)
        console.log(`[DEBUG] Tool ${toolDef.name} - schema keys:`, Object.keys(schema).slice(0, 5))
      }
      
      try {
        // Some providers (OpenAI responses API) require a plain JSON Schema object.
        // Provide an explicit JSON Schema for known tools to avoid conversion issues.
        // Convert all Zod schemas to JSON Schema for compatibility
        let parametersToUse: any = schema
        
        // For OpenAI responses API, we need to convert Zod to JSON Schema
        // Using a helper function to convert Zod schemas to JSON Schema
        if (schema && schema._def && schema._def.typeName === 'ZodObject') {
          // Convert Zod schema to JSON Schema
          const jsonSchema = convertZodToJsonSchema(schema)
          if (jsonSchema) {
            parametersToUse = jsonSchema
            if (toolDef.name === 'competitive_analysis') {
              console.log(`[DEBUG] Using converted JSON Schema for ${toolDef.name}`)
            }
          }
        }

        const toolDefWithMetadata = tool({
          description: toolDef.description,
          parameters: parametersToUse,
          // Set approval requirement if tool metadata specifies it
          ...(metadata?.requiresApproval ? { approval: true } : {}),
          execute: async (args: unknown) => {
          try {
            const result = await toolDef.execute(args)
            
            if (result && typeof result === 'object' && 'success' in result) {
              const toolResult = result as ToolExecutionResult
              if (!toolResult.success && toolResult.error) {
                throw new Error(`Tool execution failed: ${toolResult.error}`)
              }
              return toolResult.data
            }
            return result
          } catch (error) {
            throw error
          }
        },
        })
        
        toolDefinitions[toolDef.name] = toolDefWithMetadata
      } catch (error) {
        console.error(`[ERROR] Failed to create tool ${toolDef.name}:`, error)
        throw error
      }
    }

    return toolDefinitions
  }

  /**
   * Create function-style tool schemas array for providers that require
   * { type: 'function', function: { name, description, parameters } }
   */
  protected createFunctionToolSchemas(
    toolsToUse?: AgentTool[],
    context?: { conversationLength?: number; agentRole?: string; metadata?: Record<string, unknown> }
  ): Array<{
    type: 'function'
    function: { name: string; description: string; parameters: any }
  }> {
    // Resolve registered tools with full Zod schemas
    let allTools: Array<{ name: string; description: string; parameters: any; metadata?: any }>
    if (toolsToUse && toolsToUse.length > 0) {
      const toolNames = new Set(toolsToUse.map((t) => t.name))
      const research = getToolsByCategory('research')
      const validation = getToolsByCategory('validation')
      const content = getToolsByCategory('content')
      const allRegisteredTools = [...research, ...validation, ...content]
      allTools = allRegisteredTools.filter((t) => toolNames.has(t.name))
    } else {
      const research = getToolsByCategory('research')
      const validation = getToolsByCategory('validation')
      const content = getToolsByCategory('content')
      allTools = [...research, ...validation, ...content]
    }

    // Availability filtering (reuse logic from createToolLoopAgentTools)
    const availableTools = allTools.filter((toolDef) => {
      const metadata = (toolDef as any).metadata
      if (!metadata?.availabilityConditions) return true
      const conditions = metadata.availabilityConditions
      if (conditions.minConversationLength && context?.conversationLength !== undefined) {
        if (context.conversationLength < conditions.minConversationLength) return false
      }
      if (conditions.requiredContext && context?.metadata) {
        const hasAllRequired = conditions.requiredContext.every((key) => key in context.metadata)
        if (!hasAllRequired) return false
      }
      if (conditions.allowedAgents && context?.agentRole) {
        if (!conditions.allowedAgents.includes(context.agentRole)) return false
      }
      return true
    })

    // Build function tool schemas with JSON Schema parameters
    const functionTools = availableTools
      .map((toolDef) => {
        const schema = toolDef.parameters
        if (!schema) return null
        let parameters: any = schema
        if (schema && (schema as any)._def) {
          const converted = convertZodToJsonSchema(schema)
          if (converted) parameters = converted
        }

        // Fallback JSON Schemas by tool name (ensures type: object)
        const fallbackByName: Record<string, any> = {
          competitive_analysis: {
            type: 'object',
            properties: {
              competitors: { type: 'array', items: { type: 'string' } },
              focus: { type: 'string', enum: ['offerings', 'messaging', 'sentiment', 'all'], default: 'all' },
            },
            required: ['competitors'],
            additionalProperties: false,
          },
          target_market_data: {
            type: 'object',
            properties: {
              targetMarket: { type: 'string' },
              dataPoints: { type: 'array', items: { type: 'string', enum: ['demographics', 'online_behavior', 'trends', 'all'] }, default: ['all'] },
            },
            required: ['targetMarket'],
            additionalProperties: false,
          },
          channel_performance: {
            type: 'object',
            properties: {
              channels: { type: 'array', items: { type: 'string' }, description: 'Channels to research' },
            },
            required: ['channels'],
            additionalProperties: false,
          },
          web_scraper: {
            type: 'object',
            properties: {
              url: { type: 'string', format: 'uri' },
              focus: { type: 'string', enum: ['overview', 'offerings', 'pricing', 'messaging', 'all'], default: 'all' },
              includeMetadata: { type: 'boolean', default: true },
            },
            required: ['url'],
            additionalProperties: false,
          },
          consistency_checker: {
            type: 'object',
            properties: { content: { type: 'string' } },
            required: ['content'],
            additionalProperties: false,
          },
          gap_detector: {
            type: 'object',
            properties: { content: { type: 'string' } },
            required: ['content'],
            additionalProperties: false,
          },
          quality_validator: {
            type: 'object',
            properties: { content: { type: 'string' } },
            required: ['content'],
            additionalProperties: false,
          },
          refinement_suggester: {
            type: 'object',
            properties: { content: { type: 'string' }, style: { type: 'string' } },
            required: ['content'],
            additionalProperties: false,
          },
          template_generator: {
            type: 'object',
            properties: { templateType: { type: 'string' }, inputs: { type: 'object' } },
            required: ['templateType'],
            additionalProperties: true,
          },
        }

        const isValidObject = parameters && typeof parameters === 'object' && parameters.type === 'object'
        if (!isValidObject) {
          const fallback = fallbackByName[toolDef.name]
          if (fallback) {
            parameters = fallback
          } else {
            console.warn(`[WARN] No valid schema for tool ${toolDef.name}, skipping`)
            return null
          }
        }

        return {
          type: 'function' as const,
          function: {
            name: toolDef.name,
            description: toolDef.description,
            parameters,
          },
        }
      })
      .filter(Boolean) as Array<{
      type: 'function'
      function: { name: string; description: string; parameters: any }
    }>

    return functionTools
  }

  /**
   * Call another agent and get its response
   * Enables agent-to-agent communication for multi-agent workflows
   * 
   * Note: This method should be implemented by subclasses that need agent chaining.
   * The base implementation throws an error to avoid circular dependencies.
   */
  async callAgent(
    agentRole: AgentRole,
    message: AgentMessage,
    context?: AgentContext
  ): Promise<AgentResponse> {
    // Lazy import to avoid circular dependency
    const { createAgent } = await import('./index')
    
    // Create the target agent
    const targetAgent = createAgent(agentRole, {
      ...this.config,
      role: agentRole,
    })

    // Merge context with current agent's context
    const mergedContext: AgentContext = {
      ...context,
      metadata: {
        ...this.config,
        ...context?.metadata,
        callingAgent: this.config.role,
      },
    }

    // Process the message through the target agent
    return await targetAgent.processMessage(message, mergedContext)
  }
}

