/**
 * Agent-related types
 */

import type { z } from 'zod'

export type AgentRole = 'researcher' | 'validator' | 'gap-filler' | 'planner'

export interface AgentConfig {
  role: AgentRole
  name: string
  version?: string
  temperature?: number
  maxTokens?: number
}

export interface AgentMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  toolCalls?: ToolCall[]
  toolCallId?: string
}

export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, unknown>
}

export interface ToolResult {
  toolCallId: string
  result: unknown
  error?: string
}

export interface AgentResponse {
  content: string
  toolCalls?: ToolCall[]
  metadata?: Record<string, unknown>
}

export interface AgentTool {
  name: string
  description: string
  parameters: z.ZodSchema
  execute: (args: unknown) => Promise<unknown>
}

export interface AgentContext {
  sessionId?: string
  userId?: string
  workspaceId?: string
  metadata?: Record<string, unknown>
}

