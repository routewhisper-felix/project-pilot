/**
 * Tool-related types
 */

import type { z } from 'zod'

export interface ToolDefinition {
  name: string
  description: string
  parameters: z.ZodSchema
  category: ToolCategory
}

export type ToolCategory = 'research' | 'validation' | 'content'

export interface ToolExecutionResult {
  success: boolean
  data?: unknown
  error?: string
  metadata?: Record<string, unknown>
}

export interface ToolRegistryEntry {
  definition: ToolDefinition
  execute: (args: unknown) => Promise<ToolExecutionResult>
}

