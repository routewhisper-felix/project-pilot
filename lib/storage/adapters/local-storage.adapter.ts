/**
 * LocalStorage adapter implementation
 * 
 * Implements StorageAdapter using localStorage with exact Prisma schema structure.
 * Maintains indexes matching Prisma relations for efficient lookups.
 */

import type { StorageAdapter } from '../storage.interface'
import type {
  User,
  Business,
  BusinessModule,
  CreateUserInput,
  CreateBusinessInput,
  CreateModuleInput,
  SerializedUser,
  SerializedBusiness,
  SerializedBusinessModule,
} from '../types'
import {
  serializeUser,
  deserializeUser,
  serializeBusiness,
  deserializeBusiness,
  serializeBusinessModule,
  deserializeBusinessModule,
} from '../types'
import { logger } from '@/lib/errors/logger'

interface LocalStorageData {
  version: string
  users: Record<string, SerializedUser>
  businesses: Record<string, SerializedBusiness>
  modules: Record<string, SerializedBusinessModule>
  // Indexes matching Prisma relations
  userBusinesses: Record<string, string[]> // userId -> businessIds[]
  businessModules: Record<string, string[]> // businessId -> moduleIds[]
}

export class LocalStorageAdapter implements StorageAdapter {
  private storageKey = 'projectpilot_storage'
  private version = '1.0.0'

  async isAvailable(): Promise<boolean> {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
  }

  private loadData(): LocalStorageData {
    if (typeof window === 'undefined') {
      return this.getEmptyData()
    }

    try {
      const stored = localStorage.getItem(this.storageKey)
      if (!stored) {
        return this.getEmptyData()
      }

      const data: LocalStorageData = JSON.parse(stored)
      // Migrate if needed
      if (data.version !== this.version) {
        return this.migrateData(data)
      }

      return data
    } catch (error) {
      logger.error('Error loading localStorage data', error instanceof Error ? error : new Error(String(error)), {
        storageKey: this.storageKey,
      })
      return this.getEmptyData()
    }
  }

  private saveData(data: LocalStorageData): void {
    if (typeof window === 'undefined') return

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data, null, 2))
    } catch (error) {
      logger.error('Error saving localStorage data', error instanceof Error ? error : new Error(String(error)), {
        storageKey: this.storageKey,
      })
    }
  }

  private getEmptyData(): LocalStorageData {
    return {
      version: this.version,
      users: {},
      businesses: {},
      modules: {},
      userBusinesses: {},
      businessModules: {},
    }
  }

  /**
   * Migrate data from older versions to current version
   */
  private migrateData(data: LocalStorageData): LocalStorageData {
    logger.info('Migrating localStorage data', { fromVersion: data.version, toVersion: this.version })

    // For now, we reset to empty data on version mismatch
    // Future: Implement proper migration logic based on version numbers
    // Example:
    // if (data.version === '1.0.0') {
    //   // Migrate from 1.0.0 to 1.1.0
    //   data = migrateFrom1_0_0To1_1_0(data)
    // }
    
    logger.warn('Data version mismatch, resetting to empty data', {
      oldVersion: data.version,
      newVersion: this.version,
    })

    return this.getEmptyData()
  }

  private generateId(): string {
    // Use crypto.randomUUID() if available (browser or Node.js 19+)
    if (typeof window !== 'undefined' && typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID()
    }
    // Fallback for environments without crypto.randomUUID
    // Generate a CUID-like ID
    return `c${Date.now().toString(36)}${Math.random().toString(36).substring(2, 11)}`
  }

  // User operations
  async getUser(userId: string): Promise<User | null> {
    const data = this.loadData()
    const user = data.users[userId]
    return user ? deserializeUser(user) : null
  }

  async createUser(user: CreateUserInput): Promise<User> {
    const data = this.loadData()
    const id = this.generateId()
    const now = new Date()

    const newUser: User = {
      id,
      ...user,
      createdAt: now,
      updatedAt: now,
    }

    data.users[id] = serializeUser(newUser)
    this.saveData(data)

    return newUser
  }

  // Business operations
  async getBusinesses(userId: string): Promise<Business[]> {
    const data = this.loadData()
    const businessIds = data.userBusinesses[userId] || []
    return businessIds
      .map((id) => data.businesses[id])
      .filter((b) => b !== undefined)
      .map(deserializeBusiness)
  }

  async getBusiness(businessId: string): Promise<Business | null> {
    const data = this.loadData()
    const business = data.businesses[businessId]
    return business ? deserializeBusiness(business) : null
  }

  async createBusiness(business: CreateBusinessInput): Promise<Business> {
    const data = this.loadData()
    const id = this.generateId()
    const now = new Date()

    const newBusiness: Business = {
      id,
      ...business,
      createdAt: now,
      updatedAt: now,
    }

    data.businesses[id] = serializeBusiness(newBusiness)

    // Update index
    if (!data.userBusinesses[business.userId]) {
      data.userBusinesses[business.userId] = []
    }
    data.userBusinesses[business.userId].push(id)

    this.saveData(data)

    return newBusiness
  }

  async updateBusiness(businessId: string, updates: Partial<Business>): Promise<Business> {
    const data = this.loadData()
    const business = data.businesses[businessId]

    if (!business) {
      throw new Error(`Business with id ${businessId} not found`)
    }

    const updated: Business = {
      ...deserializeBusiness(business),
      ...updates,
      updatedAt: new Date(),
    }

    data.businesses[businessId] = serializeBusiness(updated)
    this.saveData(data)

    return updated
  }

  async deleteBusiness(businessId: string): Promise<void> {
    const data = this.loadData()
    const business = data.businesses[businessId]

    if (!business) {
      throw new Error(`Business with id ${businessId} not found`)
    }

    // Get userId before deleting
    const userId = business.userId

    // Delete associated modules (handle errors gracefully)
    const moduleIds = data.businessModules[businessId] || []
    for (const moduleId of moduleIds) {
      try {
        // Delete module from modules object
        if (data.modules[moduleId]) {
          delete data.modules[moduleId]
        }
      } catch (error) {
        // Log but continue - don't fail entire deletion if module deletion fails
        logger.warn('Error deleting module during business deletion', error instanceof Error ? error : new Error(String(error)), {
          moduleId,
          businessId,
        })
      }
    }

    // Remove business from businessModules index
    delete data.businessModules[businessId]

    // Remove from userBusinesses index
    if (data.userBusinesses[userId]) {
      data.userBusinesses[userId] = data.userBusinesses[userId].filter((id) => id !== businessId)
      // Clean up empty arrays
      if (data.userBusinesses[userId].length === 0) {
        delete data.userBusinesses[userId]
      }
    }

    // Delete business
    delete data.businesses[businessId]
    this.saveData(data)
  }

  // Module operations
  async getModules(businessId: string): Promise<BusinessModule[]> {
    const data = this.loadData()
    const moduleIds = data.businessModules[businessId] || []
    return moduleIds
      .map((id) => data.modules[id])
      .filter((m) => m !== undefined)
      .map(deserializeBusinessModule)
  }

  async addModule(businessId: string, module: CreateModuleInput): Promise<BusinessModule> {
    const data = this.loadData()
    const id = this.generateId()
    const now = new Date()

    const newModule: BusinessModule = {
      id,
      businessId,
      ...module,
      createdAt: now,
      updatedAt: now,
    }

    data.modules[id] = serializeBusinessModule(newModule)

    // Update index
    if (!data.businessModules[businessId]) {
      data.businessModules[businessId] = []
    }
    data.businessModules[businessId].push(id)

    this.saveData(data)

    return newModule
  }

  async updateModule(moduleId: string, updates: Partial<BusinessModule>): Promise<BusinessModule> {
    const data = this.loadData()
    const module = data.modules[moduleId]

    if (!module) {
      throw new Error(`Module with id ${moduleId} not found`)
    }

    const updated: BusinessModule = {
      ...deserializeBusinessModule(module),
      ...updates,
      updatedAt: new Date(),
    }

    data.modules[moduleId] = serializeBusinessModule(updated)
    this.saveData(data)

    return updated
  }

  async deleteModule(moduleId: string): Promise<void> {
    const data = this.loadData()
    const module = data.modules[moduleId]

    if (!module) {
      throw new Error(`Module with id ${moduleId} not found`)
    }

    // Remove from index
    const businessId = module.businessId
    if (data.businessModules[businessId]) {
      data.businessModules[businessId] = data.businessModules[businessId].filter((id) => id !== moduleId)
    }

    // Delete module
    delete data.modules[moduleId]
    this.saveData(data)
  }
}

