/**
 * Agent-related types
 */

import type { z } from 'zod'

export type AgentRole =
  | 'researcher'
  | 'validator'
  | 'gap-filler'
  | 'planner'
  | 'thinker'
  | 'executor'
  | 'competitive-analysis'
  | 'market-research'
  | 'synthesizer'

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

/**
 * Represents a chain of agent calls
 */
export interface AgentChain {
  id: string
  agents: AgentInvocation[]
  status: 'pending' | 'executing' | 'completed' | 'failed'
  results?: AgentResponse[]
  createdAt: number
  completedAt?: number
}

/**
 * Metadata for agent-to-agent calls
 */
export interface AgentInvocation {
  agentRole: AgentRole
  input: AgentMessage
  context?: AgentContext
  metadata?: Record<string, unknown>
}

/**
 * Workflow context for multi-agent execution
 */
export interface WorkflowContext {
  workflowId: string
  currentPhase: 'think' | 'plan' | 'execute' | 'synthesize'
  chain: AgentChain
  sharedState: Record<string, unknown>
  metadata?: Record<string, unknown>
}

