/**
 * Agent Orchestration Logic
 * 
 * Determines which agent to use based on conversation state and needs.
 * Supports both single agent routing and multi-agent workflows.
 */

import type { AgentRole, AgentChain, WorkflowContext, AgentContext, AgentResponse } from '@/lib/types/agents'
import { determineWorkflow, executeWorkflow } from './workflow'

interface ConversationState {
  hasProductInfo?: boolean
  hasTargetMarket?: boolean
  hasIndustryInfo?: boolean
  planningComplete?: boolean
  questionsAsked?: number
}

/**
 * Determine which agent to use based on conversation state
 * 
 * Planner is ONLY used when preparing for larger/comprehensive research.
 * For simple queries, use Researcher directly (suggestion bubbles handle clarification).
 */
export function determineAgent(
  messages: Array<{ role: string; content: string }>,
  context?: { metadata?: Record<string, unknown> }
): AgentRole {
  // Check if planning is marked as complete in context
  const state = (context?.metadata?.conversationState as ConversationState) || {}
  
  if (state.planningComplete) {
    return 'researcher'
  }

  // Extract information from conversation
  // Handle both old format (content) and new format (text/parts)
  const lastUserMsg = messages.filter((m) => m.role === 'user').pop()
  const lastUserMessage = (() => {
    if (!lastUserMsg) return ''
    const msgAny = lastUserMsg as any
    // Check for v6 parts format
    if (msgAny.parts && Array.isArray(msgAny.parts)) {
      const textParts = msgAny.parts.filter((p: any) => p.type === 'text')
      return textParts.map((p: any) => p.text || '').join('').toLowerCase()
    }
    // Check for text property (new format)
    if (msgAny.text) {
      return msgAny.text.toLowerCase()
    }
    // Fallback to content (legacy format)
    return (msgAny.content || '').toLowerCase()
  })()

  // Check for indicators of a larger/comprehensive research request
  const isComprehensiveResearch = 
    /research.*product|research.*market|research.*business|comprehensive|full|complete.*research|deep.*dive|extensive/.test(lastUserMessage)
  
  // Check if we have minimal information to proceed
  const hasProductType = /product|service|app|software|physical|goods/.test(lastUserMessage)
  const hasIndustry = /industry|market|sector|category/.test(lastUserMessage)
  const hasTarget = /target|customer|user|audience|consumer/.test(lastUserMessage)

  // Only use Planner for comprehensive research when information is missing
  // For simple queries, use Researcher directly (suggestions handle clarification)
  if (isComprehensiveResearch && !hasProductType) {
    // Check how many questions have been asked
    const questionsAsked = state.questionsAsked || 0
    
    // If we've asked 3+ questions, assume we have enough info
    if (questionsAsked >= 3) {
      return 'researcher'
    }
    
    // Use planner for comprehensive research when key info is missing
    return 'planner'
  }

  // Default to researcher for all other cases
  // Suggestion bubbles will handle clarification needs
  return 'researcher'
}

/**
 * Determine agent chain for multi-agent workflows
 */
export function determineAgentChain(
  messages: Array<{ role: string; content: string }>,
  context?: { metadata?: Record<string, unknown> }
): AgentRole[] {
  // Handle both old format (content) and new format (text/parts)
  const lastUserMsg = messages.filter((m) => m.role === 'user').pop()
  const lastUserMessage = (() => {
    if (!lastUserMsg) return ''
    const msgAny = lastUserMsg as any
    // Check for v6 parts format
    if (msgAny.parts && Array.isArray(msgAny.parts)) {
      const textParts = msgAny.parts.filter((p: any) => p.type === 'text')
      return textParts.map((p: any) => p.text || '').join('')
    }
    // Check for text property (new format)
    if (msgAny.text) {
      return msgAny.text
    }
    // Fallback to content (legacy format)
    return msgAny.content || ''
  })()

  return determineWorkflow(lastUserMessage, context as any)
}

/**
 * Route to specialized agent based on research needs
 */
export function routeToSpecializedAgent(
  researchType: 'competitive' | 'market' | 'comprehensive',
  context?: AgentContext
): AgentRole {
  switch (researchType) {
    case 'competitive':
      return 'competitive-analysis'
    case 'market':
      return 'market-research'
    case 'comprehensive':
      // For comprehensive research, use orchestrator to determine workflow
      return 'researcher' // Fallback, but workflow should handle this
    default:
      return 'researcher'
  }
}

/**
 * Execute agent chain
 */
export async function executeAgentChain(
  chain: AgentRole[],
  message: { role: string; content: string },
  context?: AgentContext
): Promise<AgentResponse[]> {
  const agentMessage = {
    role: message.role as 'user' | 'assistant',
    content: message.content,
  }

  return await executeWorkflow(chain, agentMessage, context || {})
}

/**
 * Update conversation state after agent interaction
 */
export function updateConversationState(
  currentState: ConversationState,
  agent: AgentRole,
  response: string
): ConversationState {
  const newState = { ...currentState }

  if (agent === 'planner') {
    // Check if planner is asking a question or indicating readiness
    const isQuestion = /[?]/.test(response) || /^[abc]\)/.test(response)
    
    if (isQuestion) {
      newState.questionsAsked = (newState.questionsAsked || 0) + 1
    } else if (response.toLowerCase().includes('ready') || response.toLowerCase().includes('proceed')) {
      newState.planningComplete = true
    }
  } else if (agent === 'researcher') {
    // Researcher indicates planning is complete
    newState.planningComplete = true
  }

  return newState
}

