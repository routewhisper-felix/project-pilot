/**
 * Module validation utilities
 * 
 * Provides validation functions for module data using Zod schemas.
 */

import { z } from 'zod'
import type { ModuleType, ModuleData } from './types'
import { getModuleDefinition } from './types'

/**
 * Validation result
 */
export interface ValidationResult {
  success: boolean
  errors?: z.ZodError
  data?: ModuleData
}

/**
 * Validate module data against its schema
 * 
 * @param moduleType - The module type
 * @param data - The module data to validate
 * @returns Validation result
 */
export function validateModuleData(
  moduleType: ModuleType,
  data: unknown
): ValidationResult {
  const definition = getModuleDefinition(moduleType)

  if (!definition) {
    return {
      success: false,
      errors: new z.ZodError([
        {
          code: 'custom',
          path: [],
          message: `Module type "${moduleType}" is not defined`,
        },
      ]),
    }
  }

  const result = definition.schema.safeParse(data)

  if (result.success) {
    return {
      success: true,
      data: result.data as ModuleData,
    }
  }

  return {
    success: false,
    errors: result.error,
  }
}

/**
 * Validate module data partially (for updates)
 * 
 * @param moduleType - The module type
 * @param data - The partial module data to validate
 * @returns Validation result
 */
export function validateModuleDataPartial(
  moduleType: ModuleType,
  data: unknown
): ValidationResult {
  const definition = getModuleDefinition(moduleType)

  if (!definition) {
    return {
      success: false,
      errors: new z.ZodError([
        {
          code: 'custom',
          path: [],
          message: `Module type "${moduleType}" is not defined`,
        },
      ]),
    }
  }

  // Use partial() to allow partial updates
  const partialSchema = definition.schema.partial()
  const result = partialSchema.safeParse(data)

  if (result.success) {
    return {
      success: true,
      data: result.data as ModuleData,
    }
  }

  return {
    success: false,
    errors: result.error,
  }
}

/**
 * Get validation error messages in a user-friendly format
 * 
 * @param errors - Zod error object
 * @returns Array of error messages
 */
export function getValidationErrorMessages(errors: z.ZodError): string[] {
  return errors.errors.map((error) => {
    const path = error.path.length > 0 ? error.path.join('.') : 'root'
    return `${path}: ${error.message}`
  })
}

