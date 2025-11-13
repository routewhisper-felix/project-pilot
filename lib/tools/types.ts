/**
 * Tool types and interfaces
 */

import type { z } from 'zod'
import type { ToolCategory, ToolExecutionResult } from '@/lib/types/tools'

export interface ToolSchema {
  name: string
  description: string
  parameters: z.ZodSchema
  category: ToolCategory
}

export interface ToolExecutor {
  execute: (args: unknown) => Promise<ToolExecutionResult>
}

/**
 * Tool metadata for execution control
 */
export interface ToolMetadata {
  /**
   * Whether this tool requires user approval before execution
   * Useful for sensitive operations like external API calls, data modifications, etc.
   */
  requiresApproval?: boolean
  
  /**
   * Conditions under which this tool should be available
   * If provided, tool will only be available when these conditions are met
   */
  availabilityConditions?: {
    /**
     * Minimum conversation length before tool becomes available
     */
    minConversationLength?: number
    
    /**
     * Required context keys that must be present
     */
    requiredContext?: string[]
    
    /**
     * Agent roles that can use this tool
     */
    allowedAgents?: string[]
  }
}

export interface RegisteredTool extends ToolSchema, ToolExecutor {
  metadata?: ToolMetadata
}

