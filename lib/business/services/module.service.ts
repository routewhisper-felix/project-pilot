/**
 * Module service
 * 
 * Service layer for module operations, separating business logic from storage.
 */

import type { StorageService } from '@/lib/storage/storage.service'
import type { BusinessModule, ModuleType, ModuleData } from '@/lib/storage/types'
import { NotFoundError } from '@/lib/errors'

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
   * Add a module to a business
   * 
   * @param businessId - The business ID
   * @param moduleType - The module type
   * @param moduleData - The module data
   * @returns Created module
   */
  async addModule(
    businessId: string,
    moduleType: ModuleType,
    moduleData: ModuleData
  ): Promise<BusinessModule> {
    return await this.storageService.addModuleToBusiness(businessId, moduleType, moduleData)
  }

  /**
   * Update a module
   * 
   * @param moduleId - The module ID
   * @param updates - Partial module updates
   * @returns Updated module
   * @throws {NotFoundError} If module not found
   */
  async updateModule(
    moduleId: string,
    updates: Partial<BusinessModule>
  ): Promise<BusinessModule> {
    const updated = await this.storageService.updateModule(moduleId, updates)
    if (!updated) {
      throw new NotFoundError('Module not found', { moduleId })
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
}

