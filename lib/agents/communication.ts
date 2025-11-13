/**
 * Agent-to-agent communication protocol
 * 
 * Handles context passing and response aggregation between agents.
 */

import type {
  AgentMessage,
  AgentContext,
  AgentResponse,
  AgentRole,
} from '@/lib/types/agents'

/**
 * Format for inter-agent communication
 */
export interface AgentMessageFormat {
  fromAgent: AgentRole
  toAgent: AgentRole
  content: string
  context?: AgentContext
  metadata?: Record<string, unknown>
}

/**
 * Aggregate responses from multiple agents
 */
export function aggregateAgentResponses(
  responses: AgentResponse[]
): AgentResponse {
  const aggregatedContent = responses
    .map((r) => r.content)
    .filter(Boolean)
    .join('\n\n---\n\n')

  const allToolCalls = responses
    .flatMap((r) => r.toolCalls || [])
    .filter(Boolean)

  const aggregatedMetadata = responses.reduce(
    (acc, r) => ({
      ...acc,
      ...r.metadata,
      agents: [...(acc.agents || []), r.metadata?.agent],
    }),
    {} as Record<string, unknown>
  )

  return {
    content: aggregatedContent,
    toolCalls: allToolCalls.length > 0 ? allToolCalls : undefined,
    metadata: {
      ...aggregatedMetadata,
      aggregated: true,
      agentCount: responses.length,
    },
  }
}

/**
 * Pass context between agents
 */
export function passContext(
  sourceContext: AgentContext,
  targetAgent: AgentRole,
  additionalMetadata?: Record<string, unknown>
): AgentContext {
  return {
    ...sourceContext,
    metadata: {
      ...sourceContext.metadata,
      ...additionalMetadata,
      previousAgent: sourceContext.metadata?.agent || sourceContext.metadata?.callingAgent,
      targetAgent,
    },
  }
}

/**
 * Create agent message from communication format
 */
export function createAgentMessage(
  format: AgentMessageFormat
): AgentMessage {
  return {
    role: 'user',
    content: format.content,
  }
}

