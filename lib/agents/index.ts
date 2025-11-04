/**
 * Agent system exports
 */

export * from './types'
export * from './base'
export * from './researcher'
export * from './validator'
export * from './gap-filler'
export * from './planner'
export * from './orchestrator'

export { DynamicProductResearcher } from './researcher'
export { ValidatorAgent } from './validator'
export { GapFillerAgent } from './gap-filler'
export { PlannerAgent } from './planner'

/**
 * Agent factory function
 */
import type { AgentRole } from '@/lib/types/agents'
import { DynamicProductResearcher } from './researcher'
import { ValidatorAgent } from './validator'
import { GapFillerAgent } from './gap-filler'
import { PlannerAgent } from './planner'
import type { BaseAgent } from './base'

export function createAgent(
  role: AgentRole,
  config?: Partial<import('@/lib/types/agents').AgentConfig>
): BaseAgent {
  switch (role) {
    case 'researcher':
      return new DynamicProductResearcher(config)
    case 'validator':
      return new ValidatorAgent(config)
    case 'gap-filler':
      return new GapFillerAgent(config)
    case 'planner':
      return new PlannerAgent(config)
    default:
      throw new Error(`Unknown agent role: ${role}`)
  }
}

