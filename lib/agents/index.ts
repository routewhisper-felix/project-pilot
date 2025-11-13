/**
 * Agent system exports
 */

export * from './types'
export * from './base'
export * from './researcher'
export * from './validator'
export * from './gap-filler'
export * from './planner'
export * from './thinker'
export * from './executor'
export * from './competitive-analysis'
export * from './market-research'
export * from './synthesizer'
export * from './orchestrator'
export * from './workflow'
export * from './communication'

export { DynamicProductResearcher } from './researcher'
export { ValidatorAgent } from './validator'
export { GapFillerAgent } from './gap-filler'
export { PlannerAgent } from './planner'
export { ThinkerAgent } from './thinker'
export { ExecutorAgent } from './executor'
export { CompetitiveAnalysisAgent } from './competitive-analysis'
export { MarketResearchAgent } from './market-research'
export { SynthesizerAgent } from './synthesizer'

/**
 * Agent factory function
 */
import type { AgentRole } from '@/lib/types/agents'
import { DynamicProductResearcher } from './researcher'
import { ValidatorAgent } from './validator'
import { GapFillerAgent } from './gap-filler'
import { PlannerAgent } from './planner'
import { ThinkerAgent } from './thinker'
import { ExecutorAgent } from './executor'
import { CompetitiveAnalysisAgent } from './competitive-analysis'
import { MarketResearchAgent } from './market-research'
import { SynthesizerAgent } from './synthesizer'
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
    case 'thinker':
      return new ThinkerAgent(config)
    case 'executor':
      return new ExecutorAgent(config)
    case 'competitive-analysis':
      return new CompetitiveAnalysisAgent(config)
    case 'market-research':
      return new MarketResearchAgent(config)
    case 'synthesizer':
      return new SynthesizerAgent(config)
    default:
      throw new Error(`Unknown agent role: ${role}`)
  }
}

