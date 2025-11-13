/**
 * Type guard utilities for runtime type checking
 */

import type { Business, BusinessModule, User } from '@/lib/storage/types'
import type { WizardState } from '@/lib/wizard/types'

/**
 * Type guard to check if value is a User
 */
export function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'email' in value &&
    'name' in value &&
    'createdAt' in value &&
    'updatedAt' in value &&
    typeof (value as User).id === 'string'
  )
}

/**
 * Type guard to check if value is a Business
 */
export function isBusiness(value: unknown): value is Business {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'userId' in value &&
    'name' in value &&
    'wizardData' in value &&
    'wizardCompleted' in value &&
    'createdAt' in value &&
    'updatedAt' in value &&
    typeof (value as Business).id === 'string' &&
    typeof (value as Business).userId === 'string' &&
    typeof (value as Business).name === 'string' &&
    typeof (value as Business).wizardCompleted === 'boolean'
  )
}

/**
 * Type guard to check if value is a BusinessModule
 */
export function isBusinessModule(value: unknown): value is BusinessModule {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'businessId' in value &&
    'type' in value &&
    'data' in value &&
    'status' in value &&
    'createdAt' in value &&
    'updatedAt' in value &&
    typeof (value as BusinessModule).id === 'string' &&
    typeof (value as BusinessModule).businessId === 'string' &&
    typeof (value as BusinessModule).type === 'string'
  )
}

/**
 * Type guard to check if value is a WizardState
 */
export function isWizardState(value: unknown): value is WizardState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'currentStep' in value &&
    'data' in value &&
    'completed' in value &&
    'lastUpdated' in value &&
    typeof (value as WizardState).currentStep === 'number' &&
    typeof (value as WizardState).completed === 'boolean' &&
    typeof (value as WizardState).lastUpdated === 'string'
  )
}

/**
 * Type guard to check if value is a non-empty string
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Type guard to check if value is a valid ID (non-empty string)
 */
export function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

