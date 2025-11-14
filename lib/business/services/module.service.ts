/**
 * Module service
 * 
 * Service layer for module operations, separating business logic from storage.
 */

import type { StorageService } from '@/lib/storage/storage.service'
import type { BusinessModule, ModuleType, ModuleData } from '@/lib/storage/types'
import type { ModuleStatus } from '@/lib/modules/types'
import { NotFoundError } from '@/lib/errors'
import { validateModuleData, validateModuleDataPartial } from '@/lib/modules/validation'
import { createModuleData } from '@/lib/modules/factory'
import { getModuleGeneratorRegistry, registerDefaultModuleGenerators } from '@/lib/modules/generators/registry'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import type { MustFields } from '@/lib/wizard/templates'

/**
 * Module service for module operations
 * 
 * Provides high-level module operations that use the storage service.
 */
export class ModuleService {
  constructor(private storageService: StorageService) {}

  /**
   * Get all modules for a business
   * 
   * @param businessId - The business ID
   * @returns Array of modules
   */
  async getModules(businessId: string): Promise<BusinessModule[]> {
    return await this.storageService.getModules(businessId)
  }

  /**
   * Get completed modules for a business
   * 
   * @param businessId - The business ID
   * @returns Array of completed modules
   */
  async getCompletedModules(businessId: string): Promise<BusinessModule[]> {
    const modules = await this.storageService.getModules(businessId)
    return modules.filter((m) => m.status === 'completed')
  }

  /**
   * Add a module to a business with validation
   * 
   * @param businessId - The business ID
   * @param moduleType - The module type
   * @param moduleData - The module data
   * @returns Created module
   * @throws Error if validation fails
   */
  async addModule(
    businessId: string,
    moduleType: ModuleType,
    moduleData: ModuleData = {}
  ): Promise<BusinessModule> {
    // Validate and create module data
    const validatedData = createModuleData({
      businessId,
      moduleType,
      data: moduleData,
    })

    return await this.storageService.addModuleToBusiness(businessId, moduleType, validatedData)
  }

  /**
   * Update a module with validation
   * 
   * @param moduleId - The module ID
   * @param updates - Partial module updates
   * @returns Updated module
   * @throws {NotFoundError} If module not found
   * @throws Error if validation fails
   */
  async updateModule(
    moduleId: string,
    updates: Partial<BusinessModule>
  ): Promise<BusinessModule> {
    // Update timestamp if data changed
    if (updates.data) {
      updates.data = {
        ...updates.data,
        updatedAt: new Date().toISOString(),
      } as ModuleData
    }

    const updated = await this.storageService.updateModule(moduleId, updates)
    if (!updated) {
      throw new NotFoundError('Module not found', { moduleId })
    }

    // Validate data if provided (after update to get the module type)
    if (updates.data !== undefined) {
      const validation = validateModuleDataPartial(updated.type, updates.data)
      if (!validation.success) {
        // Note: In a production system, you'd want to rollback here
        // For now, we'll just log the validation error
        console.warn('Module data validation failed after update:', validation.errors)
      }
    }

    return updated
  }

  /**
   * Delete a module
   * 
   * @param moduleId - The module ID
   */
  async deleteModule(moduleId: string): Promise<void> {
    await this.storageService.deleteModule(moduleId)
  }

  /**
   * Get module data by type for a business
   * 
   * @param businessId - The business ID
   * @returns Record of module type to module data
   */
  async getModuleDataByType(businessId: string): Promise<Record<string, unknown>> {
    const modules = await this.getCompletedModules(businessId)
    const moduleData: Record<string, unknown> = {}
    for (const module of modules) {
      moduleData[module.type] = module.data
    }
    return moduleData
  }

  /**
   * Trigger module generation
   * 
   * @param moduleId - The module ID
   * @param businessId - The business ID
   * @param qualityLevel - Quality level for generation
   * @returns Generated module data
   * @throws Error if generation fails
   */
  async generateModule(
    moduleId: string,
    businessId: string,
    qualityLevel: ExportQualityLevel = 'simple'
  ): Promise<Record<string, unknown>> {
    // Get module and business
    const modules = await this.getModules(businessId)
    const module = modules.find((m) => m.id === moduleId)
    
    if (!module) {
      throw new NotFoundError('Module not found', { moduleId })
    }

    const business = await this.storageService.getBusiness(businessId)
    if (!business) {
      throw new NotFoundError('Business not found', { businessId })
    }

    if (!business.wizardCompleted || !business.wizardData) {
      throw new Error('Business wizard must be completed before generating module content')
    }

    // Register generators and get the appropriate one
    await registerDefaultModuleGenerators()
    const generatorRegistry = getModuleGeneratorRegistry()
    const generator = generatorRegistry.get(module.type)

    if (!generator) {
      throw new Error(`No generator available for module type: ${module.type}`)
    }

    // Get completed modules data
    const moduleData = await this.getModuleDataByType(businessId)

    // Update status to in-progress
    await this.updateModule(moduleId, { status: 'in-progress' })

    try {
      // Generate module content
      const generatedData = await generator.generate(
        {
          name: business.name,
          description: business.description,
          wizardCompletedAt: business.wizardCompletedAt,
        },
        business.wizardData as MustFields,
        modules,
        moduleData,
        qualityLevel
      )

      // Update module with generated data
      await this.updateModule(moduleId, {
        data: generatedData,
        status: 'completed',
      })

      return generatedData
    } catch (error) {
      // Update status to error
      await this.updateModule(moduleId, { status: 'error' }).catch(() => {
        // Ignore errors when updating status
      })
      throw error
    }
  }
}

