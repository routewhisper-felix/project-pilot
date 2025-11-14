/**
 * Module generator type definitions
 * 
 * Defines types for module generators that create module content using AI.
 */

import type { BusinessModule } from '@/lib/storage/types'
import type { MustFields } from '@/lib/wizard/templates'
import type { ExportQualityLevel } from '@/lib/business/export/types'

/**
 * Context information available to module generators
 */
export interface ModuleGeneratorContext {
  business: {
    id: string
    name: string
    description: string | null
    wizardCompletedAt: Date | null
  }
  wizardData: MustFields
  modules: BusinessModule[]
  moduleData: Record<string, unknown>
  qualityLevel: ExportQualityLevel
  dateStr: string
}

/**
 * Options for module generation
 */
export interface ModuleGenerationOptions {
  qualityLevel?: ExportQualityLevel
  onProgress?: (progress: ModuleGenerationProgress) => void
}

/**
 * Progress information during module generation
 */
export interface ModuleGenerationProgress {
  step: string
  status: 'started' | 'in-progress' | 'completed' | 'error'
  message: string
  progress: number
}

/**
 * Result of module generation
 */
export interface ModuleGenerationResult {
  data: Record<string, unknown>
  metadata?: {
    generationTime?: number
    steps?: string[]
    [key: string]: unknown
  }
}

