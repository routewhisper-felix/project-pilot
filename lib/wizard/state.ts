/**
 * Wizard state management with StorageService integration
 * 
 * Manages wizard state and integrates with StorageService for persistence.
 * Maintains backward compatibility with existing localStorage-based state.
 */

import type { WizardState, WizardStorage } from './types'
import { WIZARD_STORAGE_KEY, WIZARD_STEPS } from './types'
import type { MustFields } from './templates'
import type { StorageService } from '@/lib/storage/storage.service'
import { DEFAULT_USER_ID, DEFAULT_USER_ID_CACHE_KEY } from '@/lib/constants'
import { logger } from '@/lib/errors/logger'

/**
 * Get wizard state from localStorage (backward compatibility)
 */
export function getWizardState(): WizardState | null {
  if (typeof window === 'undefined') return null

  try {
    const stored = localStorage.getItem(WIZARD_STORAGE_KEY)
    if (!stored) return null

    const data: WizardStorage = JSON.parse(stored)
    return data.wizard
  } catch (error) {
    logger.error('Error loading wizard state', error instanceof Error ? error : new Error(String(error)))
    return null
  }
}

/**
 * Save wizard state to localStorage (backward compatibility)
 */
export function saveWizardState(state: WizardState): void {
  if (typeof window === 'undefined') return

  try {
    const storage: WizardStorage = {
      wizard: {
        ...state,
        lastUpdated: new Date().toISOString(),
      },
    }
    localStorage.setItem(WIZARD_STORAGE_KEY, JSON.stringify(storage, null, 2))
  } catch (error) {
    logger.error('Error saving wizard state', error instanceof Error ? error : new Error(String(error)))
  }
}

/**
 * Update a specific field in wizard state
 */
export function updateWizardField(
  field: keyof MustFields,
  value: string,
  currentState: WizardState
): WizardState {
  const updatedState: WizardState = {
    ...currentState,
    data: {
      ...currentState.data,
      [field]: value,
    },
  }
  saveWizardState(updatedState)
  return updatedState
}

/**
 * Clear wizard state from localStorage
 */
export function clearWizardState(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(WIZARD_STORAGE_KEY)
}

/**
 * Get wizard data as MustFields (for submission)
 */
export function getWizardData(state: WizardState): Partial<MustFields> {
  return state.data
}

/**
 * Check if wizard is complete
 */
export function isWizardComplete(state: WizardState): boolean {
  const requiredFields: Array<keyof MustFields> = [
    'businessOrOfferingName',
    'targetMarket',
    'coreCustomerNeedOrDesire',
    'valueProposition',
    'shortTermBusinessGoals',
  ]

  return requiredFields.every((field) => {
    const value = state.data[field]
    return value && value.trim().length > 0
  })
}

/**
 * Initialize wizard state
 */
export function initializeWizardState(): WizardState {
  const existing = getWizardState()
  if (existing) {
    return existing
  }

  const initialState: WizardState = {
    currentStep: 0,
    data: {},
    completed: false,
    lastUpdated: new Date().toISOString(),
  }

  saveWizardState(initialState)
  return initialState
}

/**
 * Get or create default user
 * 
 * For single-user mode, we use the first user we find, or create one.
 * This ensures we always use the same user across all sessions.
 * Caches the default user ID in localStorage for faster access.
 */
export async function getOrCreateDefaultUser(
  storageService: StorageService
): Promise<string> {
  // First, check cached default user ID
  if (typeof window !== 'undefined') {
    try {
      const cachedUserId = localStorage.getItem(DEFAULT_USER_ID_CACHE_KEY)
      if (cachedUserId) {
        const user = await storageService.getUser(cachedUserId)
        if (user) {
          return user.id
        }
        // Cache is stale, remove it
        localStorage.removeItem(DEFAULT_USER_ID_CACHE_KEY)
      }
    } catch (error) {
      // If cache check fails, continue with normal lookup
    }
  }

  // Try to get the default user by ID (for backward compatibility)
  let user = await storageService.getUser(DEFAULT_USER_ID)
  if (user) {
    // Cache the default user ID
    if (typeof window !== 'undefined') {
      localStorage.setItem(DEFAULT_USER_ID_CACHE_KEY, user.id)
    }
    return user.id
  }

  // Get all users from localStorage to find the first one
  // Since we can't query all users through the adapter, we check localStorage directly
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('projectpilot_storage')
      if (stored) {
        const data = JSON.parse(stored)
        const users = data.users || {}
        const userIds = Object.keys(users)
        
        // If we have existing users, use the first one (oldest)
        if (userIds.length > 0) {
          // Sort by creation date to get the oldest user
          const sortedUserIds = userIds.sort((a, b) => {
            const userA = users[a]
            const userB = users[b]
            if (!userA || !userB) return 0
            return new Date(userA.createdAt).getTime() - new Date(userB.createdAt).getTime()
          })
          
          const firstUserId = sortedUserIds[0]
          const existingUser = await storageService.getUser(firstUserId)
          if (existingUser) {
            // Cache the default user ID
            localStorage.setItem(DEFAULT_USER_ID_CACHE_KEY, existingUser.id)
            return existingUser.id
          }
        }
      }
    } catch (error) {
      // If lookup fails, continue with creating a new user
    }
  }

  // No existing users found, create a new one
  user = await storageService.createUser({
    email: null,
    name: null,
  })
  
  // Cache the new user ID
  if (typeof window !== 'undefined') {
    localStorage.setItem(DEFAULT_USER_ID_CACHE_KEY, user.id)
  }
  
  return user.id
}

/**
 * Get or create default business for user
 */
export async function getOrCreateDefaultBusiness(
  storageService: StorageService,
  userId: string
): Promise<string> {
  const businesses = await storageService.getBusinesses(userId)
  if (businesses.length > 0) {
    return businesses[0].id
  }

  // Create default business
  const business = await storageService.createBusiness({
    userId,
    name: 'My Business',
    description: null,
  })

  return business.id
}

/**
 * Save wizard data to business
 */
export async function saveWizardDataToBusiness(
  storageService: StorageService,
  businessId: string,
  wizardData: Partial<MustFields>,
  wizardCompleted: boolean = false
): Promise<void> {
  await storageService.updateBusiness(businessId, {
    wizardData: wizardData, // Keep as Partial until complete
    wizardCompleted,
    wizardCompletedAt: wizardCompleted ? new Date() : null,
  })
}

/**
 * Load wizard state from business
 * 
 * Converts business wizard data to wizard state, ensuring currentStep is always
 * within valid bounds (0 to WIZARD_STEPS.length - 1).
 */
export async function loadWizardStateFromBusiness(
  storageService: StorageService,
  businessId: string
): Promise<WizardState | null> {
  const business = await storageService.getBusiness(businessId)
  if (!business) {
    return null
  }

  // Convert business to wizard state
  const wizardData = (business.wizardData || {}) as Partial<MustFields>
  const filledFieldsCount = Object.keys(wizardData).length
  
  // Clamp currentStep to valid range (0 to WIZARD_STEPS.length - 1)
  // If wizard is completed, set to last step; otherwise, set to next unfilled step
  let currentStep: number
  if (business.wizardCompleted) {
    // If completed, show the last step
    currentStep = WIZARD_STEPS.length - 1
  } else {
    // Otherwise, clamp to valid range (next unfilled step, or last step if all filled)
    currentStep = Math.min(filledFieldsCount, WIZARD_STEPS.length - 1)
  }

  return {
    currentStep,
    data: wizardData,
    completed: business.wizardCompleted,
    lastUpdated: business.updatedAt.toISOString(),
  }
}
