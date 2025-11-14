/**
 * Module generator registry
 * 
 * Registry for managing module generators that create module content using AI.
 */

import type { ModuleType } from '@/lib/modules/types'
import type { ModuleGenerator } from './base'

class ModuleGeneratorRegistry {
  private generators: Map<ModuleType, ModuleGenerator> = new Map()

  /**
   * Register a module generator
   * 
   * @param moduleType - The module type
   * @param generator - The generator instance
   */
  register(moduleType: ModuleType, generator: ModuleGenerator): void {
    this.generators.set(moduleType, generator)
  }

  /**
   * Get a generator for a module type
   * 
   * @param moduleType - The module type
   * @returns The generator instance or undefined if not found
   */
  get(moduleType: ModuleType): ModuleGenerator | undefined {
    return this.generators.get(moduleType)
  }

  /**
   * Check if a generator is registered for a module type
   * 
   * @param moduleType - The module type
   * @returns True if generator is registered
   */
  has(moduleType: ModuleType): boolean {
    return this.generators.has(moduleType)
  }

  /**
   * Get all registered module types
   * 
   * @returns Array of module types that have generators
   */
  getAllTypes(): ModuleType[] {
    return Array.from(this.generators.keys())
  }

  /**
   * Unregister a generator
   * 
   * @param moduleType - The module type
   */
  unregister(moduleType: ModuleType): void {
    this.generators.delete(moduleType)
  }
}

// Singleton instance
let registryInstance: ModuleGeneratorRegistry | null = null

/**
 * Get the module generator registry instance
 */
export function getModuleGeneratorRegistry(): ModuleGeneratorRegistry {
  if (!registryInstance) {
    registryInstance = new ModuleGeneratorRegistry()
  }
  return registryInstance
}

// Track if generators have been registered
let generatorsRegistered = false

/**
 * Generator registration map
 * Maps module types to their generator import paths and class names
 */
const GENERATOR_REGISTRATIONS: Array<{
  moduleType: ModuleType
  importPath: string
  className: string
}> = [
  {
    moduleType: 'brand-tone-guide',
    importPath: './brand-tone-guide.generator',
    className: 'BrandToneGuideGenerator',
  },
  {
    moduleType: 'business-summary',
    importPath: './business-summary.generator',
    className: 'BusinessSummaryGenerator',
  },
]

/**
 * Register default module generators
 * This should be called during app initialization
 * Safe to call multiple times - will only register once
 */
export async function registerDefaultModuleGenerators(): Promise<void> {
  if (generatorsRegistered) {
    return
  }

  const registry = getModuleGeneratorRegistry()
  const errors: Array<{ moduleType: string; error: unknown }> = []

  // Register all generators using the registration map
  for (const registration of GENERATOR_REGISTRATIONS) {
    // Skip if already registered
    if (registry.has(registration.moduleType)) {
      continue
    }

    try {
      const module = await import(registration.importPath)
      const GeneratorClass = module[registration.className]

      if (!GeneratorClass) {
        throw new Error(
          `Generator class "${registration.className}" not found in ${registration.importPath}`
        )
      }

      registry.register(registration.moduleType, new GeneratorClass())
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error)
      errors.push({
        moduleType: registration.moduleType,
        error: errorMessage,
      })
      console.error(
        `Failed to register ${registration.moduleType} generator:`,
        error
      )
    }
  }

  // If any generators failed to register, throw an error with details
  if (errors.length > 0) {
    const errorDetails = errors
      .map((e) => `${e.moduleType}: ${e.error}`)
      .join('; ')
    throw new Error(
      `Failed to register ${errors.length} generator(s): ${errorDetails}`
    )
  }

  generatorsRegistered = true
}

