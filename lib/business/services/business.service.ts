/**
 * Business service
 * 
 * Service layer for business operations, separating business logic from storage.
 */

import type { StorageService } from '@/lib/storage/storage.service'
import type { Business, BusinessWithModules } from '@/lib/storage/types'
import type { MustFields } from '@/lib/wizard/templates'
import { NotFoundError } from '@/lib/errors'

/**
 * Business service for business operations
 * 
 * Provides high-level business operations that use the storage service.
 */
export class BusinessService {
  constructor(private storageService: StorageService) {}

  /**
   * Get a business by ID with all its modules
   * 
   * @param businessId - The business ID
   * @returns Business with modules or null if not found
   */
  async getBusinessWithModules(businessId: string): Promise<BusinessWithModules | null> {
    return await this.storageService.getBusinessWithModules(businessId)
  }

  /**
   * Get a business by ID
   * 
   * @param businessId - The business ID
   * @returns Business or null if not found
   */
  async getBusiness(businessId: string): Promise<Business | null> {
    return await this.storageService.getBusiness(businessId)
  }

  /**
   * Validate that a business exists and has completed wizard
   * 
   * @param businessId - The business ID
   * @throws {NotFoundError} If business not found
   * @throws {Error} If wizard not completed
   */
  async validateBusinessForExport(businessId: string): Promise<Business> {
    const business = await this.storageService.getBusiness(businessId)
    
    if (!business) {
      throw new NotFoundError('Business not found', { businessId })
    }

    if (!business.wizardCompleted || !business.wizardData) {
      throw new Error('Business wizard must be completed before exporting summary')
    }

    return business
  }

  /**
   * Update wizard data for a business
   * 
   * @param businessId - The business ID
   * @param wizardData - The wizard data to save
   * @param completed - Whether the wizard is completed
   */
  async updateWizardData(
    businessId: string,
    wizardData: Partial<MustFields> | MustFields,
    completed: boolean
  ): Promise<Business> {
    const updates: Partial<Business> = {
      wizardData,
      wizardCompleted: completed,
      wizardCompletedAt: completed ? new Date() : null,
    }

    return await this.storageService.updateBusiness(businessId, updates)
  }

  /**
   * Get wizard data for a business
   * 
   * @param businessId - The business ID
   * @returns Wizard data or null if not found
   */
  async getWizardData(businessId: string): Promise<MustFields | null> {
    const business = await this.storageService.getBusiness(businessId)
    if (!business || !business.wizardData) {
      return null
    }
    return business.wizardData as MustFields
  }
}

