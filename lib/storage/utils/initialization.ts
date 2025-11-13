/**
 * Storage initialization utilities
 * 
 * Common initialization patterns for storage services.
 */

import type { StorageService } from '@/lib/storage/storage.service'
import { logger } from '@/lib/errors/logger'

/**
 * Initialize storage service with migration and consolidation
 * 
 * Performs common initialization tasks:
 * - Migrates old wizard data to new format
 * - Consolidates data to default user
 * 
 * @param storageService - The storage service to initialize
 * @returns Promise that resolves when initialization is complete
 */
export async function initializeStorageService(storageService: StorageService): Promise<void> {
  try {
    // Migrate old wizard data to new format
    const { migrateOldWizardData, consolidateDataToDefaultUser } = await import('./migration-helpers')
    
    await migrateOldWizardData(storageService).catch((err) => {
      logger.warn('Migration error (non-fatal)', err instanceof Error ? err : new Error(String(err)))
    })
    
    // Consolidate all data to default user (first/oldest user)
    await consolidateDataToDefaultUser(storageService).catch((err) => {
      logger.warn('Consolidation error (non-fatal)', err instanceof Error ? err : new Error(String(err)))
    })
  } catch (error) {
    logger.error('Error initializing storage service', error instanceof Error ? error : new Error(String(error)))
    // Don't throw - allow graceful degradation
  }
}

