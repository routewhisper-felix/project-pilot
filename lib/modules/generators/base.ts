/**
 * Module generator base classes and interfaces
 * 
 * Provides the foundation for all module generators with common functionality.
 */

import type { BusinessModule } from '@/lib/storage/types'
import type { MustFields } from '@/lib/wizard/templates'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import type {
  ModuleGeneratorContext,
  ModuleGenerationOptions,
  ModuleGenerationResult,
} from './types'

/**
 * Interface that all module generators must implement
 */
export interface ModuleGenerator {
  /**
   * Generate module content
   * 
   * @param business - Business information
   * @param wizardData - Wizard data (MustFields)
   * @param modules - All modules for the business
   * @param moduleData - Data from completed modules
   * @param qualityLevel - Quality level for generation
   * @returns Generated module data
   */
  generate(
    business: {
      name: string
      description: string | null
      wizardCompletedAt: Date | null
    },
    wizardData: MustFields,
    modules: BusinessModule[],
    moduleData: Record<string, unknown>,
    qualityLevel?: ExportQualityLevel
  ): Promise<Record<string, unknown>>
}

/**
 * Abstract base class for module generators
 * 
 * Provides common functionality for building context and handling errors.
 */
export abstract class BaseModuleGenerator implements ModuleGenerator {
  /**
   * Generate module content (must be implemented by subclasses)
   */
  abstract generate(
    business: {
      name: string
      description: string | null
      wizardCompletedAt: Date | null
    },
    wizardData: MustFields,
    modules: BusinessModule[],
    moduleData: Record<string, unknown>,
    qualityLevel?: ExportQualityLevel
  ): Promise<Record<string, unknown>>

  /**
   * Build generator context from inputs
   */
  protected buildContext(
    business: {
      name: string
      description: string | null
      wizardCompletedAt: Date | null
    },
    wizardData: MustFields,
    modules: BusinessModule[],
    moduleData: Record<string, unknown>,
    qualityLevel: ExportQualityLevel = 'simple'
  ): ModuleGeneratorContext {
    const businessName = business.name
    const businessDescription = business.description || ''
    const dateStr = business.wizardCompletedAt
      ? new Date(business.wizardCompletedAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })

    const completedModules = modules
      .filter((m) => m.status === 'completed')
      .map((m) => ({ type: m.type, data: m.data }))

    return {
      business: {
        id: '', // Will be set by caller if needed
        name: businessName,
        description: businessDescription,
        wizardCompletedAt: business.wizardCompletedAt,
      },
      wizardData,
      modules,
      moduleData,
      qualityLevel,
      dateStr,
    }
  }

  /**
   * Validate that business has completed wizard
   */
  protected validateBusinessForGeneration(
    business: {
      name: string
      description: string | null
      wizardCompletedAt: Date | null
    },
    wizardData: MustFields
  ): void {
    if (!wizardData) {
      throw new Error('Business wizard data is required before generating module content')
    }
    // Note: wizardCompletedAt can be null if wizard was just completed
    // We check wizardData instead as the source of truth
  }

  /**
   * Format date string consistently
   */
  protected formatDate(date: Date | null): string {
    if (!date) {
      return new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }

    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
}

