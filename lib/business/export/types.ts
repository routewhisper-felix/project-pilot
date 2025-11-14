/**
 * Export quality level types and configuration
 */

export type ExportQualityLevel = 'simple' | 'standard' | 'detailed' | 'expert'

/**
 * Disabled quality levels (visible but not clickable)
 * Remove levels from this array to re-enable them
 */
export const DISABLED_QUALITY_LEVELS: ExportQualityLevel[] = ['detailed', 'expert']

export interface QualityLevelConfig {
  model: 'gpt-5-mini' | 'gpt-5'
  reasoningEffort: 'minimal' | 'low' | 'medium' | 'high'
  textVerbosity: 'low' | 'medium' | 'high'
  intermediateMaxTokens: number
  synthesisMaxTokens: number
  estimatedTime: string
  description: string
}

export const QUALITY_LEVEL_CONFIG: Record<ExportQualityLevel, QualityLevelConfig> = {
  simple: {
    model: 'gpt-5-mini',
    reasoningEffort: 'low',
    textVerbosity: 'low',
    intermediateMaxTokens: 2000,
    synthesisMaxTokens: 12000,
    estimatedTime: '2-3 min',
    description: 'Fast generation with essential insights',
  },
  standard: {
    model: 'gpt-5-mini',
    reasoningEffort: 'medium',
    textVerbosity: 'medium',
    intermediateMaxTokens: 2500,
    synthesisMaxTokens: 14000,
    estimatedTime: '3-4 min',
    description: 'Balanced analysis with good detail',
  },
  detailed: {
    model: 'gpt-5',
    reasoningEffort: 'medium',
    textVerbosity: 'high',
    intermediateMaxTokens: 3000,
    synthesisMaxTokens: 16000,
    estimatedTime: '5-7 min',
    description: 'Comprehensive analysis with deep insights',
  },
  expert: {
    model: 'gpt-5',
    reasoningEffort: 'high',
    textVerbosity: 'high',
    intermediateMaxTokens: 4000,
    synthesisMaxTokens: 16000,
    estimatedTime: '10 min',
    description: 'Maximum detail with extensive reasoning',
  },
}

