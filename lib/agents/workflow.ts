/**
 * Workflow coordinator for multi-agent execution
 * 
 * Defines common workflows and coordinates multi-agent execution.
 */

import type {
  AgentRole,
  AgentChain,
  WorkflowContext,
  AgentMessage,
  AgentContext,
  AgentResponse,
} from '@/lib/types/agents'
import { createAgent } from './index'
import { passContext } from './communication'

/**
 * Common workflow definitions
 */
export const WORKFLOWS = {
  THINK_PLAN_EXECUTE: ['thinker', 'planner', 'executor'] as AgentRole[],
  THINK_PLAN_EXECUTE_SYNTHESIZE: ['thinker', 'planner', 'executor', 'synthesizer'] as AgentRole[],
  COMPREHENSIVE_RESEARCH: ['thinker', 'planner', 'executor', 'competitive-analysis', 'market-research', 'synthesizer'] as AgentRole[],
  SIMPLE_RESEARCH: ['researcher'] as AgentRole[],
} as const

/**
 * Execute a workflow chain
 */
export async function executeWorkflow(
  workflow: AgentRole[],
  initialMessage: AgentMessage,
  context: AgentContext
): Promise<AgentResponse[]> {
  const responses: AgentResponse[] = []
  let currentContext = context
  let currentMessage = initialMessage

  for (const agentRole of workflow) {
    const agent = createAgent(agentRole, {
      ...context.metadata,
    })

    // Pass context to next agent
    currentContext = passContext(currentContext, agentRole, {
      workflowPhase: agentRole,
      previousResponses: responses,
    })

    // Execute agent
    const response = await agent.processMessage(currentMessage, currentContext)

    responses.push(response)

    // Update message for next agent (use response as input)
    currentMessage = {
      role: 'assistant',
      content: response.content,
      toolCalls: response.toolCalls,
    }

    // Update context with agent's response
    currentContext = {
      ...currentContext,
      metadata: {
        ...currentContext.metadata,
        [`${agentRole}Response`]: response,
      },
    }
  }

  return responses
}

/**
 * Create workflow context
 */
export function createWorkflowContext(
  workflowId: string,
  workflow: AgentRole[],
  initialContext: AgentContext
): WorkflowContext {
  return {
    workflowId,
    currentPhase: 'think',
    chain: {
      id: workflowId,
      agents: [],
      status: 'pending',
      createdAt: Date.now(),
    },
    sharedState: {},
    metadata: {
      ...initialContext.metadata,
      workflow,
    },
  }
}

/**
 * Determine workflow based on request type
 */
export function determineWorkflow(
  message: string,
  context?: AgentContext
): AgentRole[] {
  const lowerMessage = message.toLowerCase()

  // Check for comprehensive research indicators
  const isComprehensive =
    /comprehensive|full|complete.*research|deep.*dive|extensive|thorough/.test(
      lowerMessage
    ) ||
    context?.metadata?.workflowType === 'comprehensive'

  // Check for simple query indicators
  const isSimple =
    /simple|quick|just|only/.test(lowerMessage) ||
    context?.metadata?.workflowType === 'simple'

  if (isComprehensive) {
    return WORKFLOWS.COMPREHENSIVE_RESEARCH
  }

  if (isSimple) {
    return WORKFLOWS.SIMPLE_RESEARCH
  }

  // Default to think-plan-execute-synthesize
  return WORKFLOWS.THINK_PLAN_EXECUTE_SYNTHESIZE
}

