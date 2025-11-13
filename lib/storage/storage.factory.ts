/**
 * Storage factory
 * 
 * Factory to create storage service with configurable backends.
 * Handles server-side vs client-side differences.
 */

import { LocalStorageAdapter } from './adapters/local-storage.adapter'
import { PrismaAdapter } from './adapters/prisma.adapter'
import { StorageService, type StorageMode } from './storage.service'
import { loadStorageConfig } from './storage.config'
import type { StorageAdapter } from './storage.interface'

export class StorageFactory {
  /**
   * Create storage service with default configuration
   * 
   * On server-side, automatically includes Prisma adapter if available.
   * On client-side, uses localStorage only (database operations via API routes).
   * 
   * @param mode - Optional storage mode override ('localStorage', 'database', or 'dual')
   * @returns Configured StorageService instance
   */
  static create(mode?: StorageMode): StorageService {
    const localStorageAdapter = new LocalStorageAdapter()

    // Load mode from config if not provided
    const config = loadStorageConfig()
    const storageMode = mode || config.mode

    // Database adapter: server-side only
    // On client-side, database operations should go through API routes
    let databaseAdapter: StorageAdapter | undefined
    if (typeof window === 'undefined') {
      // Server-side: create Prisma adapter instance
      // The adapter will lazily initialize Prisma Client when needed
      // and gracefully fall back if Prisma is not available
      databaseAdapter = new PrismaAdapter()
    }

    const service = new StorageService(localStorageAdapter, databaseAdapter)
    service.setMode(storageMode)
    return service
  }

  /**
   * Create storage service with custom adapters
   */
  static createWithAdapters(
    localStorageAdapter: LocalStorageAdapter,
    databaseAdapter?: StorageAdapter,
    mode: StorageMode = 'dual'
  ): StorageService {
    const service = new StorageService(localStorageAdapter, databaseAdapter)
    service.setMode(mode)
    return service
  }
}

