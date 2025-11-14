/**
 * Module factory
 * 
 * Provides factory functions for creating and validating module instances.
 */

import type { ModuleType, ModuleData, ModuleStatus } from './types'
import { getModuleDefinition } from './types'
import { validateModuleData } from './validation'

/**
 * Options for creating a module
 */
export interface CreateModuleOptions {
  businessId: string
  moduleType: ModuleType
  data?: ModuleData
  status?: ModuleStatus
}

/**
 * Create a new module instance with validation
 * 
 * @param options - Module creation options
 * @returns Module data with defaults applied
 * @throws Error if module type is invalid or data validation fails
 */
export function createModuleData(options: CreateModuleOptions): ModuleData {
  const { moduleType, data = {} } = options

  // Get module definition
  const definition = getModuleDefinition(moduleType)
  if (!definition) {
    throw new Error(`Module type "${moduleType}" is not defined`)
  }

  // Set default timestamps
  const now = new Date().toISOString()
  const moduleData: ModuleData = {
    ...data,
    createdAt: data.createdAt || now,
    updatedAt: data.updatedAt || now,
  }

  // Validate module data
  const validation = validateModuleData(moduleType, moduleData)
  if (!validation.success) {
    throw new Error(
      `Invalid module data: ${validation.errors?.errors.map((e) => e.message).join(', ')}`
    )
  }

  return validation.data || moduleData
}

/**
 * Create module data with default status
 * 
 * @param options - Module creation options
 * @returns Module data with status set to 'pending' if not provided
 */
export function createModuleDataWithDefaults(
  options: CreateModuleOptions
): ModuleData & { status: ModuleStatus } {
  const data = createModuleData(options)
  return {
    ...data,
    status: options.status || 'pending',
  } as ModuleData & { status: ModuleStatus }
}

