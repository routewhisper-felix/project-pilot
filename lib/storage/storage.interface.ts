/**
 * Storage adapter interface
 * 
 * Abstract interface that both localStorage and database implementations follow.
 * This allows for easy switching between storage backends.
 * 
 * All adapters must implement this interface to ensure consistent behavior
 * across different storage mechanisms.
 */

import type {
  User,
  Business,
  BusinessModule,
  CreateUserInput,
  CreateBusinessInput,
  CreateModuleInput,
} from './types'

/**
 * Storage adapter interface
 * 
 * Defines the contract for storage implementations (localStorage, database, etc.)
 * All storage operations must be implemented according to this interface.
 */
export interface StorageAdapter {
  /**
   * Check if the storage adapter is available
   * 
   * @returns Promise resolving to true if adapter is available, false otherwise
   */
  isAvailable(): Promise<boolean>

  /**
   * Get a user by ID
   * 
   * @param userId - The user ID to retrieve
   * @returns Promise resolving to user or null if not found
   */
  getUser(userId: string): Promise<User | null>

  /**
   * Create a new user
   * 
   * @param user - User data to create
   * @returns Promise resolving to created user
   */
  createUser(user: CreateUserInput): Promise<User>

  /**
   * Get all businesses for a user
   * 
   * @param userId - The user ID
   * @returns Promise resolving to array of businesses
   */
  getBusinesses(userId: string): Promise<Business[]>

  /**
   * Get a business by ID
   * 
   * @param businessId - The business ID to retrieve
   * @returns Promise resolving to business or null if not found
   */
  getBusiness(businessId: string): Promise<Business | null>

  /**
   * Create a new business
   * 
   * @param business - Business data to create
   * @returns Promise resolving to created business
   */
  createBusiness(business: CreateBusinessInput): Promise<Business>

  /**
   * Update an existing business
   * 
   * @param businessId - The business ID to update
   * @param updates - Partial business data to update
   * @returns Promise resolving to updated business
   */
  updateBusiness(businessId: string, updates: Partial<Business>): Promise<Business>

  /**
   * Delete a business and all associated modules
   * 
   * @param businessId - The business ID to delete
   * @returns Promise that resolves when deletion is complete
   */
  deleteBusiness(businessId: string): Promise<void>

  /**
   * Get all modules for a business
   * 
   * @param businessId - The business ID
   * @returns Promise resolving to array of modules
   */
  getModules(businessId: string): Promise<BusinessModule[]>

  /**
   * Add a module to a business
   * 
   * @param businessId - The business ID
   * @param module - Module data to create
   * @returns Promise resolving to created module
   */
  addModule(businessId: string, module: CreateModuleInput): Promise<BusinessModule>

  /**
   * Update an existing module
   * 
   * @param moduleId - The module ID to update
   * @param updates - Partial module data to update
   * @returns Promise resolving to updated module
   */
  updateModule(moduleId: string, updates: Partial<BusinessModule>): Promise<BusinessModule>

  /**
   * Delete a module
   * 
   * @param moduleId - The module ID to delete
   * @returns Promise that resolves when deletion is complete
   */
  deleteModule(moduleId: string): Promise<void>
}

