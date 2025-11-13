/**
 * Storage types from Prisma schema with extensions
 */

import type { MustFields } from '@/lib/wizard/templates'

// Re-export Prisma types when Prisma Client is generated
// For now, define types matching Prisma schema
export interface User {
  id: string
  email: string | null
  name: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Business {
  id: string
  userId: string
  name: string
  description: string | null
  wizardData: Partial<MustFields> | MustFields | null // MustFields as JSON (can be partial during wizard)
  wizardCompleted: boolean
  wizardCompletedAt: Date | null
  overviewEnhancedData: Record<string, { hash: string; data: unknown; createdAt: string }> | null // Field-level enhanced data
  overviewLayout: { hash: string; layout: unknown; createdAt: string } | null // LLM-generated layout specification
  createdAt: Date
  updatedAt: Date
}

export interface BusinessModule {
  id: string
  businessId: string
  type: ModuleType
  data: ModuleData // ModuleData as JSON
  status: ModuleStatus
  createdAt: Date
  updatedAt: Date
}

// Prisma types with relations
export type UserWithBusinesses = User & { businesses: Business[] }
export type BusinessWithModules = Business & { modules: BusinessModule[] }

// Module types
export type ModuleType = 'persona-generation' | 'brand-tone-guide' | 'market-analysis' | string
export type ModuleStatus = 'pending' | 'in-progress' | 'completed' | 'error'
export type ModuleData = Record<string, unknown>

// Wizard data type
export interface BusinessWizardData extends MustFields {}

// Storage adapter types
export type CreateUserInput = Omit<User, 'id' | 'createdAt' | 'updatedAt'>
export type CreateBusinessInput = Omit<Business, 'id' | 'createdAt' | 'updatedAt'>
export type CreateModuleInput = Omit<BusinessModule, 'id' | 'businessId' | 'createdAt' | 'updatedAt'>

// Date serialization helpers for localStorage
export interface SerializedUser {
  id: string
  email: string | null
  name: string | null
  createdAt: string
  updatedAt: string
}

export interface SerializedBusiness {
  id: string
  userId: string
  name: string
  description: string | null
  wizardData: Partial<MustFields> | MustFields | null
  wizardCompleted: boolean
  wizardCompletedAt: string | null
  overviewEnhancedData: Record<string, { hash: string; data: unknown; createdAt: string }> | null
  overviewLayout: { hash: string; layout: unknown; createdAt: string } | null
  createdAt: string
  updatedAt: string
}

export interface SerializedBusinessModule {
  id: string
  businessId: string
  type: ModuleType
  data: ModuleData
  status: ModuleStatus
  createdAt: string
  updatedAt: string
}

// Serialization helpers
export function serializeUser(user: User): SerializedUser {
  return {
    ...user,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export function deserializeUser(user: SerializedUser): User {
  return {
    ...user,
    createdAt: new Date(user.createdAt),
    updatedAt: new Date(user.updatedAt),
  }
}

export function serializeBusiness(business: Business): SerializedBusiness {
  return {
    ...business,
    wizardCompletedAt: business.wizardCompletedAt?.toISOString() || null,
    createdAt: business.createdAt.toISOString(),
    updatedAt: business.updatedAt.toISOString(),
  }
}

export function deserializeBusiness(business: SerializedBusiness): Business {
  return {
    ...business,
    wizardCompletedAt: business.wizardCompletedAt ? new Date(business.wizardCompletedAt) : null,
    createdAt: new Date(business.createdAt),
    updatedAt: new Date(business.updatedAt),
  }
}

export function serializeBusinessModule(module: BusinessModule): SerializedBusinessModule {
  return {
    ...module,
    createdAt: module.createdAt.toISOString(),
    updatedAt: module.updatedAt.toISOString(),
  }
}

export function deserializeBusinessModule(module: SerializedBusinessModule): BusinessModule {
  return {
    ...module,
    createdAt: new Date(module.createdAt),
    updatedAt: new Date(module.updatedAt),
  }
}

