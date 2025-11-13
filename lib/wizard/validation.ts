/**
 * Wizard validation utilities
 */

import type { MustFields } from './templates'
import type { WizardStep } from './types'

export interface ValidationResult {
  valid: boolean
  error?: string
}

/**
 * Validate a single wizard field
 * 
 * @param field - The wizard step field to validate
 * @param value - The value to validate
 * @returns Validation result with valid flag and optional error message
 * 
 * @example
 * ```typescript
 * const result = validateField('businessOrOfferingName', 'My Business')
 * if (!result.valid) {
 *   console.error(result.error)
 * }
 * ```
 */
export function validateField(
  field: WizardStep,
  value: string
): ValidationResult {
  if (!value || value.trim().length === 0) {
    return {
      valid: false,
      error: 'This field is required',
    }
  }

  const trimmedValue = value.trim()

  // Minimum length validation
  if (trimmedValue.length < 3) {
    return {
      valid: false,
      error: 'Please provide at least 3 characters',
    }
  }

  // Field-specific validation
  switch (field) {
    case 'businessOrOfferingName':
      if (trimmedValue.length < 5) {
        return {
          valid: false,
          error: 'Business name should be at least 5 characters',
        }
      }
      break

    case 'targetMarket':
      if (trimmedValue.length < 5) {
        return {
          valid: false,
          error: 'Target market description should be at least 5 characters',
        }
      }
      break

    case 'coreCustomerNeedOrDesire':
      if (trimmedValue.length < 10) {
        return {
          valid: false,
          error: 'Please provide a more detailed description (at least 10 characters)',
        }
      }
      break

    case 'valueProposition':
      if (trimmedValue.length < 10) {
        return {
          valid: false,
          error: 'Please provide a more detailed value proposition (at least 10 characters)',
        }
      }
      break

    case 'shortTermBusinessGoals':
      if (trimmedValue.length < 10) {
        return {
          valid: false,
          error: 'Please provide more detailed goals (at least 10 characters)',
        }
      }
      break
  }

  return { valid: true }
}

/**
 * Validate all fields in wizard data
 * 
 * @param data - Partial wizard data to validate
 * @returns Validation result with valid flag and error map
 * 
 * @example
 * ```typescript
 * const result = validateWizardData(wizardData)
 * if (!result.valid) {
 *   // Display errors: result.errors
 * }
 * ```
 */
export function validateWizardData(
  data: Partial<MustFields>
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {}
  const fields: Array<keyof MustFields> = [
    'businessOrOfferingName',
    'targetMarket',
    'coreCustomerNeedOrDesire',
    'valueProposition',
    'shortTermBusinessGoals',
  ]

  for (const field of fields) {
    const value = data[field] || ''
    const result = validateField(field, value)
    if (!result.valid && result.error) {
      errors[field] = result.error
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

