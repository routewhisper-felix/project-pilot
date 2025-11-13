/**
 * Module component registry
 * 
 * Registry for mapping module types to their React components.
 * This allows dynamic loading of module components.
 */

import type { ModuleType } from './types'
import type { ComponentType } from 'react'

export interface ModuleComponentProps {
  module: import('@/lib/storage/types').BusinessModule
  business: import('@/lib/storage/types').Business
  onUpdate?: (moduleId: string, data: import('./types').ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: import('./types').ModuleStatus) => Promise<void>
}

type ModuleComponent = ComponentType<ModuleComponentProps>

class ModuleComponentRegistry {
  private components: Map<ModuleType, () => Promise<{ default: ModuleComponent }>> = new Map()

  /**
   * Register a module component
   */
  register(type: ModuleType, componentLoader: () => Promise<{ default: ModuleComponent }>): void {
    this.components.set(type, componentLoader)
  }

  /**
   * Get a module component loader
   */
  get(type: ModuleType): (() => Promise<{ default: ModuleComponent }>) | undefined {
    return this.components.get(type)
  }

  /**
   * Check if a module component is registered
   */
  has(type: ModuleType): boolean {
    return this.components.has(type)
  }

  /**
   * Get all registered module types
   */
  getAllTypes(): ModuleType[] {
    return Array.from(this.components.keys())
  }
}

// Singleton instance
let registryInstance: ModuleComponentRegistry | null = null

/**
 * Get the module component registry instance
 */
export function getModuleComponentRegistry(): ModuleComponentRegistry {
  if (!registryInstance) {
    registryInstance = new ModuleComponentRegistry()
  }
  return registryInstance
}

/**
 * Register default module components
 * This should be called during app initialization
 */
export function registerDefaultModuleComponents(): void {
  const registry = getModuleComponentRegistry()

  // Register persona generation module
  registry.register('persona-generation', () =>
    import('@/components/modules/PersonaGenerationModule')
  )

  // Register brand tone guide module
  registry.register('brand-tone-guide', () =>
    import('@/components/modules/BrandToneGuideModule')
  )

  // Register market analysis module
  registry.register('market-analysis', () =>
    import('@/components/modules/MarketAnalysisModule')
  )

  // Register business summary module
  registry.register('business-summary', () =>
    import('@/components/modules/BusinessSummaryModule')
  )
}

