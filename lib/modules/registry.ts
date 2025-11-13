/**
 * Module registry
 * 
 * Registry for managing extensible modules that can be added to businesses.
 */

import type { ModuleDefinition, ModuleType } from './types'
import { MODULE_DEFINITIONS } from './types'

export class ModuleRegistry {
  private modules: Map<ModuleType, ModuleDefinition> = new Map()

  constructor() {
    // Register default modules
    this.registerDefaultModules()
  }

  /**
   * Register default modules
   */
  private registerDefaultModules(): void {
    Object.values(MODULE_DEFINITIONS)
      .filter((module): module is ModuleDefinition => module !== undefined)
      .forEach((module) => {
        this.modules.set(module.type, module)
      })
  }

  /**
   * Register a new module
   */
  register(module: ModuleDefinition): void {
    this.modules.set(module.type, module)
  }

  /**
   * Get module definition by type
   */
  get(type: ModuleType): ModuleDefinition | undefined {
    return this.modules.get(type)
  }

  /**
   * Get all registered modules
   */
  getAll(): ModuleDefinition[] {
    return Array.from(this.modules.values())
  }

  /**
   * Get modules by category
   */
  getByCategory(category: string): ModuleDefinition[] {
    return this.getAll().filter((module) => module.category === category)
  }

  /**
   * Check if module type is registered
   */
  has(type: ModuleType): boolean {
    return this.modules.has(type)
  }

  /**
   * Unregister a module
   */
  unregister(type: ModuleType): void {
    this.modules.delete(type)
  }
}

// Singleton instance
let registryInstance: ModuleRegistry | null = null

/**
 * Get the module registry instance
 */
export function getModuleRegistry(): ModuleRegistry {
  if (!registryInstance) {
    registryInstance = new ModuleRegistry()
  }
  return registryInstance
}

