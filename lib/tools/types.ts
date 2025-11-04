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

export interface RegisteredTool extends ToolSchema, ToolExecutor {}

