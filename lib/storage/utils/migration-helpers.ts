/**
 * Migration helpers for consolidating storage data
 * 
 * Utilities for migrating and consolidating existing storage data.
 */

import type { StorageService } from '../storage.service'
import {
  getOrCreateDefaultUser,
  getOrCreateDefaultBusiness,
} from '@/lib/wizard/state'
import { logger } from '@/lib/errors/logger'

/**
 * Migrate old wizard storage to new business-based storage
 * 
 * This function:
 * 1. Checks if old wizard data exists
 * 2. Migrates completed wizard data to business-based storage
 * 3. Always cleans up old wizard data after migration
 */
export async function migrateOldWizardData(storageService: StorageService): Promise<void> {
  if (typeof window === 'undefined') return

  const oldWizardKey = 'projectpilot_wizard_data'
  
  try {
    // Check if old wizard data exists
    const oldWizardData = localStorage.getItem(oldWizardKey)
    
    if (!oldWizardData) {
      return // No old data to migrate
    }

    const oldData = JSON.parse(oldWizardData)
    const wizardState = oldData?.wizard

    // If we have completed wizard data, migrate it
    if (wizardState && wizardState.completed && wizardState.data && Object.keys(wizardState.data).length > 0) {
      // Get the default user (will use first existing user)
      const userId = await getOrCreateDefaultUser(storageService)
      const businessId = await getOrCreateDefaultBusiness(storageService, userId)

      // Get the business
      const business = await storageService.getBusiness(businessId)
      if (business) {
        // Update business with wizard data if it's not already complete
        const needsUpdate = 
          !business.wizardCompleted ||
          JSON.stringify(business.wizardData) !== JSON.stringify(wizardState.data)
        
        if (needsUpdate && wizardState.completed) {
          await storageService.updateBusiness(businessId, {
            wizardData: wizardState.data,
            wizardCompleted: wizardState.completed,
            wizardCompletedAt: wizardState.completed ? new Date(wizardState.lastUpdated) : null,
          })
        }
      }
    }

    // Always clean up old wizard data after migration attempt (whether successful or not)
    // The new storage system is now the source of truth
    localStorage.removeItem(oldWizardKey)
  } catch (error) {
    logger.error('Error migrating old wizard data', error instanceof Error ? error : new Error(String(error)), {
      oldWizardKey,
    })
    // Even on error, clean up old data to prevent conflicts
    try {
      localStorage.removeItem(oldWizardKey)
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Consolidate all businesses under the default user
 * 
 * This migrates all existing businesses from multiple users
 * to the default user (first/oldest user).
 */
export async function consolidateDataToDefaultUser(
  storageService: StorageService
): Promise<void> {
  if (typeof window === 'undefined') return

  try {
    // Get default user (first/oldest user)
    const defaultUserId = await getOrCreateDefaultUser(storageService)

    // Get all data from localStorage
    const stored = localStorage.getItem('projectpilot_storage')
    if (!stored) {
      return
    }

    const data = JSON.parse(stored)
    const businesses = data.businesses || {}
    const userBusinesses = data.userBusinesses || {}

    // Find all businesses from other users
    const businessesToMigrate: string[] = []
    for (const [userId, businessIds] of Object.entries(userBusinesses)) {
      if (userId !== defaultUserId && Array.isArray(businessIds)) {
        businessesToMigrate.push(...businessIds)
      }
    }

    // Migrate businesses to default user
    for (const businessId of businessesToMigrate) {
      const business = businesses[businessId]
      if (!business) continue

      // Update business userId
      await storageService.updateBusiness(businessId, {
        userId: defaultUserId,
      } as Partial<{ userId: string }>)
    }

    // Update userBusinesses index
    if (data.userBusinesses) {
      // Get all businesses for default user
      const defaultUserBusinesses = (data.userBusinesses[defaultUserId] || []) as string[]
      
      // Add migrated businesses
      const allBusinessIds = new Set(defaultUserBusinesses)
      businessesToMigrate.forEach((id) => allBusinessIds.add(id))
      
      // Update index
      data.userBusinesses[defaultUserId] = Array.from(allBusinessIds)
      
      // Remove businesses from other users
      for (const userId of Object.keys(data.userBusinesses)) {
        if (userId !== defaultUserId) {
          delete data.userBusinesses[userId]
        }
      }
      
      // Save updated data
      localStorage.setItem('projectpilot_storage', JSON.stringify(data, null, 2))
    }
  } catch (error) {
    logger.error('Error consolidating data', error instanceof Error ? error : new Error(String(error)))
    // Don't throw - consolidation failures shouldn't break the app
  }
}


