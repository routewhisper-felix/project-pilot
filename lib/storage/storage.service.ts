/**
 * Dual storage service
 * 
 * Service layer supporting multiple storage backends simultaneously.
 * Supports on-the-fly switching between localStorage, database, or both.
 */

import type { StorageAdapter } from './storage.interface'
import type {
  User,
  Business,
  BusinessModule,
  CreateUserInput,
  CreateBusinessInput,
  CreateModuleInput,
  BusinessWithModules,
} from './types'
import type { ModuleType, ModuleData } from './types'
import { StorageError, NotFoundError, InternalError } from '@/lib/errors'
import { logger } from '@/lib/errors/logger'
import { STORAGE_MODES } from '@/lib/constants'

export type StorageMode = typeof STORAGE_MODES[keyof typeof STORAGE_MODES]

/**
 * Dual storage service supporting multiple backends
 * 
 * Provides a unified interface for storage operations across localStorage and database.
 * Supports three modes: localStorage-only, database-only, or dual (both).
 * 
 * @example
 * ```typescript
 * const storageService = StorageFactory.create()
 * const business = await storageService.getBusiness(businessId)
 * ```
 */
export class StorageService {
  private localStorageAdapter: StorageAdapter
  private databaseAdapter: StorageAdapter | null
  private mode: StorageMode = 'localStorage'

  /**
   * Create a new StorageService instance
   * 
   * @param localStorageAdapter - Adapter for localStorage operations
   * @param databaseAdapter - Optional adapter for database operations
   */
  constructor(localStorageAdapter: StorageAdapter, databaseAdapter?: StorageAdapter) {
    this.localStorageAdapter = localStorageAdapter
    this.databaseAdapter = databaseAdapter || null
  }

  /**
   * Set storage mode on the fly
   * 
   * @param mode - Storage mode: 'localStorage', 'database', or 'dual'
   */
  setMode(mode: StorageMode): void {
    this.mode = mode
  }

  /**
   * Get current storage mode
   * 
   * @returns Current storage mode
   */
  getMode(): StorageMode {
    return this.mode
  }

  /**
   * Get active adapter(s) based on current mode
   */
  private async getAdapters(): Promise<StorageAdapter[]> {
    if (this.mode === 'localStorage') {
      return [this.localStorageAdapter]
    }

    if (this.mode === 'database' && this.databaseAdapter) {
      const available = await this.databaseAdapter.isAvailable()
      return available ? [this.databaseAdapter] : [this.localStorageAdapter]
    }

    if (this.mode === 'dual' && this.databaseAdapter) {
      const dbAvailable = await this.databaseAdapter.isAvailable()
      return dbAvailable
        ? [this.localStorageAdapter, this.databaseAdapter]
        : [this.localStorageAdapter]
    }

    return [this.localStorageAdapter]
  }

  /**
   * Execute write operation on all active adapters
   * In dual mode, both adapters must succeed (or at least one must succeed)
   * In single mode, the single adapter must succeed
   */
  private async executeWrite<T>(
    operation: (adapter: StorageAdapter) => Promise<T>,
    operationName: string,
    context?: Record<string, unknown>
  ): Promise<T> {
    const adapters = await this.getAdapters()
    const isDualMode = this.mode === 'dual' && adapters.length > 1

    if (adapters.length === 0) {
      throw new StorageError(`No adapters available for ${operationName}`, undefined, context)
    }

    // Execute on all adapters
    const results = await Promise.allSettled(
      adapters.map((adapter) => operation(adapter))
    )

    // Collect successful and failed results
    const successes = results.filter((r) => r.status === 'fulfilled')
    const failures = results.filter((r) => r.status === 'rejected')

    // In dual mode, we want both to succeed, but we'll accept if at least one succeeds
    // In single mode, we require success
    if (successes.length === 0) {
      // All adapters failed
      const firstFailure = failures[0]
      if (firstFailure.status === 'rejected') {
        throw new StorageError(
          `Failed to ${operationName}: all adapters failed`,
          firstFailure.reason instanceof Error ? firstFailure.reason : new Error(String(firstFailure.reason)),
          { ...context, adapterCount: adapters.length, failures: failures.length }
        )
      }
    }

    // Return first successful result
    const firstSuccess = successes[0]
    if (firstSuccess.status === 'fulfilled') {
      const result = firstSuccess.value

      // In dual mode, log if one adapter failed (but don't throw)
      if (isDualMode && failures.length > 0) {
        logger.warn(
          `${operationName} succeeded on some adapters but failed on others`,
          undefined,
          {
            ...context,
            successfulAdapters: successes.length,
            failedAdapters: failures.length,
            mode: this.mode,
          }
        )
      }

      return result
    }

    // This should never happen, but TypeScript needs it
    throw new StorageError(`Unexpected error in ${operationName}`, undefined, context)
  }

  /**
   * Get a user by ID
   * 
   * @param userId - The user ID to retrieve
   * @returns User object or null if not found
   * @throws {StorageError} If all adapters fail
   */
  // User operations
  async getUser(userId: string): Promise<User | null> {
    const adapters = await this.getAdapters()
    for (const adapter of adapters) {
      try {
        const result = await adapter.getUser(userId)
        if (result) return result
      } catch (error) {
        logger.warn('Adapter getUser failed, trying next', error instanceof Error ? error : new Error(String(error)), {
          adapter: adapter.constructor.name,
          userId,
        })
        continue
      }
    }
    return null
  }

  /**
   * Create a new user
   * 
   * @param user - User data to create
   * @returns Created user object
   * @throws {StorageError} If creation fails in all adapters
   */
  async createUser(user: CreateUserInput): Promise<User> {
    return this.executeWrite(
      (adapter) => adapter.createUser(user),
      'create user',
      { userId: user.email || 'unknown' }
    )
  }

  /**
   * Get all businesses for a user
   * 
   * @param userId - The user ID
   * @returns Array of business objects
   */
  // Business operations
  async getBusinesses(userId: string): Promise<Business[]> {
    const adapters = await this.getAdapters()
    const isDualMode = this.mode === 'dual' && adapters.length > 1

    if (isDualMode) {
      // In dual mode, try all adapters and merge results
      const results = await Promise.allSettled(
        adapters.map((adapter) => adapter.getBusinesses(userId))
      )

      // Collect all successful results
      const allBusinesses: Business[] = []
      const businessMap = new Map<string, Business>()

      for (const result of results) {
        if (result.status === 'fulfilled') {
          // Merge businesses by ID (deduplicate)
          for (const business of result.value) {
            if (!businessMap.has(business.id)) {
              businessMap.set(business.id, business)
              allBusinesses.push(business)
            }
          }
        }
      }

      return allBusinesses
    }

    // Single mode: try adapters sequentially
    for (const adapter of adapters) {
      try {
        const result = await adapter.getBusinesses(userId)
        if (result && result.length > 0) return result
      } catch (error) {
        logger.warn('Adapter getBusinesses failed, trying next', error instanceof Error ? error : new Error(String(error)), {
          adapter: adapter.constructor.name,
          userId,
        })
        continue
      }
    }
    return []
  }

  /**
   * Get a business by ID
   * 
   * @param businessId - The business ID to retrieve
   * @returns Business object or null if not found
   */
  async getBusiness(businessId: string): Promise<Business | null> {
    const adapters = await this.getAdapters()
    for (const adapter of adapters) {
      try {
        const result = await adapter.getBusiness(businessId)
        if (result) return result
      } catch (error) {
        logger.warn('Adapter getBusiness failed, trying next', error instanceof Error ? error : new Error(String(error)), {
          adapter: adapter.constructor.name,
          businessId,
        })
        continue
      }
    }
    return null
  }

  /**
   * Create a new business
   * 
   * @param business - Business data to create
   * @returns Created business object
   * @throws {StorageError} If creation fails in all adapters
   */
  async createBusiness(business: CreateBusinessInput): Promise<Business> {
    return this.executeWrite(
      (adapter) => adapter.createBusiness(business),
      'create business',
      { businessName: business.name }
    )
  }

  /**
   * Update an existing business
   * 
   * @param businessId - The business ID to update
   * @param updates - Partial business data to update
   * @returns Updated business object
   * @throws {StorageError} If update fails in all adapters
   * @throws {NotFoundError} If business not found
   */
  async updateBusiness(businessId: string, updates: Partial<Business>): Promise<Business> {
    return this.executeWrite(
      (adapter) => adapter.updateBusiness(businessId, updates),
      'update business',
      { businessId }
    )
  }

  /**
   * Delete a business and all associated modules
   * 
   * @param businessId - The business ID to delete
   * @throws {StorageError} If deletion fails in all adapters
   */
  async deleteBusiness(businessId: string): Promise<void> {
    await this.executeWrite(
      (adapter) => adapter.deleteBusiness(businessId),
      'delete business',
      { businessId }
    )
  }

  /**
   * Get all modules for a business
   * 
   * @param businessId - The business ID
   * @returns Array of module objects
   */
  // Module operations
  async getModules(businessId: string): Promise<BusinessModule[]> {
    const adapters = await this.getAdapters()
    const isDualMode = this.mode === 'dual' && adapters.length > 1

    if (isDualMode) {
      // In dual mode, try all adapters and merge results
      const results = await Promise.allSettled(
        adapters.map((adapter) => adapter.getModules(businessId))
      )

      // Collect all successful results
      const allModules: BusinessModule[] = []
      const moduleMap = new Map<string, BusinessModule>()

      for (const result of results) {
        if (result.status === 'fulfilled') {
          // Merge modules by ID (deduplicate)
          for (const module of result.value) {
            if (!moduleMap.has(module.id)) {
              moduleMap.set(module.id, module)
              allModules.push(module)
            }
          }
        }
      }

      return allModules
    }

    // Single mode: try adapters sequentially
    for (const adapter of adapters) {
      try {
        const result = await adapter.getModules(businessId)
        if (result && result.length > 0) return result
      } catch {
        continue
      }
    }
    return []
  }

  /**
   * Add a module to a business
   * 
   * @param businessId - The business ID
   * @param module - Module data to create
   * @returns Created module object
   * @throws {StorageError} If creation fails in all adapters
   */
  async addModule(businessId: string, module: CreateModuleInput): Promise<BusinessModule> {
    return this.executeWrite(
      (adapter) => adapter.addModule(businessId, module),
      'add module',
      { businessId, moduleType: module.type }
    )
  }

  /**
   * Update an existing module
   * 
   * @param moduleId - The module ID to update
   * @param updates - Partial module data to update
   * @returns Updated module object
   * @throws {StorageError} If update fails in all adapters
   */
  async updateModule(moduleId: string, updates: Partial<BusinessModule>): Promise<BusinessModule> {
    return this.executeWrite(
      (adapter) => adapter.updateModule(moduleId, updates),
      'update module',
      { moduleId }
    )
  }

  /**
   * Delete a module
   * 
   * @param moduleId - The module ID to delete
   * @throws {StorageError} If deletion fails in all adapters
   */
  async deleteModule(moduleId: string): Promise<void> {
    await this.executeWrite(
      (adapter) => adapter.deleteModule(moduleId),
      'delete module',
      { moduleId }
    )
  }

  /**
   * Get a business with all its modules
   * 
   * @param businessId - The business ID
   * @returns Business with modules or null if business not found
   */
  // Business logic methods
  async getBusinessWithModules(businessId: string): Promise<BusinessWithModules | null> {
    const business = await this.getBusiness(businessId)
    if (!business) return null

    const modules = await this.getModules(businessId)
    return {
      ...business,
      modules,
    }
  }

  /**
   * Add a module to a business with simplified API
   * 
   * @param businessId - The business ID
   * @param moduleType - Type of module to add
   * @param moduleData - Module data
   * @returns Created module object
   * @throws {StorageError} If creation fails
   */
  async addModuleToBusiness(
    businessId: string,
    moduleType: ModuleType,
    moduleData: ModuleData
  ): Promise<BusinessModule> {
    return await this.addModule(businessId, {
      type: moduleType,
      data: moduleData,
      status: 'pending',
    })
  }

  /**
   * Sync data between backends when in dual mode
   * 
   * @deprecated Not yet implemented. Requires export/compare methods on adapters.
   * Future implementation would:
   * 1. Compare data between localStorage and database
   * 2. Identify differences
   * 3. Sync missing or updated data
   * 4. Handle conflicts (last write wins, or ask user)
   */
  async syncData(): Promise<void> {
    if (this.mode !== 'dual' || !this.databaseAdapter) {
      return
    }

    const dbAvailable = await this.databaseAdapter.isAvailable()
    if (!dbAvailable) {
      logger.warn('Database adapter not available for sync', undefined, { mode: this.mode })
      return
    }

    // Implementation pending: Requires export and comparison methods
    logger.info('Sync requested but not yet implemented', undefined, { mode: this.mode })
  }
}

