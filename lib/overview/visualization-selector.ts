/**
 * Visualization selector utilities
 * 
 * Provides logic for selecting appropriate visualization types based on field content.
 * The actual LLM-based selection will be done in the API endpoint.
 */

import type { MustFields } from '@/lib/wizard/templates'

export type VisualizationType =
  | 'title-subtitle'
  | 'demographics'
  | 'segments'
  | 'metrics'
  | 'flow'
  | 'list'
  | 'problem-solution'
  | 'text'
  | 'comparison'
  | 'features'
  | 'progress'
  | 'timeline'
  | 'dashboard'

/**
 * Get default visualization type for a field (fallback)
 */
export function getDefaultVisualizationType(field: keyof MustFields): VisualizationType {
  const defaults: Record<keyof MustFields, VisualizationType> = {
    businessOrOfferingName: 'title-subtitle',
    targetMarket: 'segments',
    coreCustomerNeedOrDesire: 'problem-solution',
    valueProposition: 'features',
    shortTermBusinessGoals: 'progress',
  }

  return defaults[field] || 'text'
}

/**
 * Estimate content complexity (simple heuristic)
 */
export function estimateContentComplexity(content: string): 'simple' | 'medium' | 'complex' {
  const length = content.length
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
  const hasNumbers = /\d/.test(content)
  const hasLists = /[•\-\*]|\d+\./.test(content)

  if (length < 100 && sentences < 3) return 'simple'
  if (length > 500 || sentences > 8 || hasLists) return 'complex'
  return 'medium'
}

/**
 * Suggest column span based on content complexity and visualization type
 */
export function suggestColumnSpan(
  complexity: 'simple' | 'medium' | 'complex',
  visualizationType: VisualizationType
): number {
  // Base spans by visualization type
  const baseSpans: Record<VisualizationType, number> = {
    'title-subtitle': 12, // Always full width
    demographics: 6,
    segments: 4,
    metrics: 4,
    flow: 8,
    list: 6,
    'problem-solution': 8,
    text: 6,
    comparison: 6,
    features: 6,
    progress: 6,
    timeline: 8,
    dashboard: 12,
  }

  let span = baseSpans[visualizationType] || 6

  // Adjust based on complexity
  if (complexity === 'simple' && span > 4) {
    span = Math.max(4, span - 2)
  } else if (complexity === 'complex' && span < 12) {
    span = Math.min(12, span + 2)
  }

  return span
}

/**
 * Suggest minimum height based on content
 */
export function suggestMinHeight(
  complexity: 'simple' | 'medium' | 'complex',
  visualizationType: VisualizationType
): string | undefined {
  if (visualizationType === 'title-subtitle') {
    return 'auto' // No min height for title
  }

  if (complexity === 'simple') {
    return '200px'
  } else if (complexity === 'complex') {
    return '400px'
  }

  return '300px' // Default for medium
}

/**
 * Map visualization type to component name
 */
export function getVisualizationComponentName(visualizationType: VisualizationType): string {
  const componentMap: Record<VisualizationType, string> = {
    'title-subtitle': 'TitleSubtitle',
    demographics: 'DemographicsChart',
    segments: 'SegmentsList',
    metrics: 'MetricsGrid',
    flow: 'FlowDiagram',
    list: 'InsightList',
    'problem-solution': 'ProblemSolution',
    text: 'TextContent',
    comparison: 'ComparisonGrid',
    features: 'FeaturesGrid',
    progress: 'ProgressDashboard',
    timeline: 'TimelineView',
    dashboard: 'MetricsDashboard',
  }

  return componentMap[visualizationType] || 'TextContent'
}

