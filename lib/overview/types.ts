/**
 * Overview enhancement and layout types
 * 
 * Defines types for LLM-enhanced overview data and layout specifications.
 */

import type { MustFields } from '@/lib/wizard/templates'

/**
 * Layout specification for the overview dashboard
 */
export interface LayoutSpec {
  grid: {
    columns: number // Total columns in grid (e.g., 12)
    rows: 'auto' | number // Auto or fixed row count
    gap: string // Gap between items (e.g., '1.5rem', '1.5rem')
  }
  items: Array<{
    field: keyof MustFields | 'businessName' // Field name
    colSpan: number // Columns this item spans (1-12)
    rowSpan?: number // Rows this item spans (optional)
    order: number // Display order
    minHeight?: string // Minimum height (e.g., '200px', 'auto')
    responsive?: {
      sm?: { colSpan: number; order: number } // 640px+
      md?: { colSpan: number; order: number } // 768px+
      lg?: { colSpan: number; order: number } // 1024px+
      xl?: { colSpan: number; order: number } // 1280px+
    }
    visualizationType: string // Type of visualization
  }>
  sections?: Array<{
    title?: string
    items: Array<keyof MustFields | 'businessName'> // Field names in this section
    layout: 'grid' | 'flow' | 'stack'
  }>
}

/**
 * Enhanced data for business name field
 */
export interface BusinessNameEnhanced {
  title: string
  subtitle?: string
  category?: string
  visualizationType: 'title-subtitle'
  suggestedLayout: {
    colSpan: number
    order: number
    minHeight?: string
  }
}

/**
 * Enhanced data for target market field
 */
export interface TargetMarketEnhanced {
  demographics?: Array<{ label: string; percentage: number }>
  size?: string
  characteristics: string[]
  segments: string[]
  visualizationType: 'demographics' | 'segments' | 'metrics' | 'list'
  suggestedLayout: {
    colSpan: number
    order: number
    minHeight?: string
  }
}

/**
 * Enhanced data for customer need field
 */
export interface CustomerNeedEnhanced {
  problem: string
  painPoints: string[]
  opportunity?: string
  visualizationType: 'flow' | 'list' | 'problem-solution' | 'text'
  suggestedLayout: {
    colSpan: number
    order: number
    minHeight?: string
  }
}

/**
 * Enhanced data for value proposition field
 */
export interface ValuePropositionEnhanced {
  differentiators: string[]
  advantages: string[]
  metrics?: Array<{ label: string; value: string }>
  visualizationType: 'comparison' | 'features' | 'metrics' | 'list'
  suggestedLayout: {
    colSpan: number
    order: number
    minHeight?: string
  }
}

/**
 * Enhanced data for business goals field
 */
export interface BusinessGoalsEnhanced {
  goals: Array<{
    description: string
    targetValue?: string // The target value/metric extracted from the goal description (e.g., "15%", "75%", "2 sessions")
    progress?: number | null // 0-100, null if not mentioned
    metrics?: string[]
    timeline?: string
  }>
  visualizationType: 'progress' | 'timeline' | 'dashboard' | 'list'
  suggestedLayout: {
    colSpan: number
    order: number
    minHeight?: string
  }
}

/**
 * Union type for all enhanced field data
 */
export type EnhancedFieldData =
  | BusinessNameEnhanced
  | TargetMarketEnhanced
  | CustomerNeedEnhanced
  | ValuePropositionEnhanced
  | BusinessGoalsEnhanced

/**
 * Cached enhanced data structure (field-level)
 */
export interface CachedEnhancedData {
  businessName?: {
    hash: string
    data: BusinessNameEnhanced
    createdAt: string
  }
  businessOrOfferingName?: {
    hash: string
    data: BusinessNameEnhanced
    createdAt: string
  }
  targetMarket?: {
    hash: string
    data: TargetMarketEnhanced
    createdAt: string
  }
  coreCustomerNeedOrDesire?: {
    hash: string
    data: CustomerNeedEnhanced
    createdAt: string
  }
  valueProposition?: {
    hash: string
    data: ValuePropositionEnhanced
    createdAt: string
  }
  shortTermBusinessGoals?: {
    hash: string
    data: BusinessGoalsEnhanced
    createdAt: string
  }
}

/**
 * Cached layout structure
 */
export interface CachedLayout {
  hash: string
  layout: LayoutSpec
  createdAt: string
}

/**
 * Complete enhanced overview data
 */
export interface EnhancedOverviewData {
  enhancedData: CachedEnhancedData
  layout: CachedLayout | null
}

