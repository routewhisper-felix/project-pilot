/**
 * Wizard-related constants
 */

import type { WizardStep } from '@/lib/wizard/types'

export const WIZARD_STORAGE_KEY = 'projectpilot_wizard_data'

export const DEFAULT_USER_ID_CACHE_KEY = 'projectpilot_default_user_id'

export const WIZARD_STEPS: readonly WizardStep[] = [
  'businessOrOfferingName',
  'targetMarket',
  'coreCustomerNeedOrDesire',
  'valueProposition',
  'shortTermBusinessGoals',
] as const

export const REQUIRED_WIZARD_FIELDS: readonly WizardStep[] = [
  'businessOrOfferingName',
  'targetMarket',
  'coreCustomerNeedOrDesire',
  'valueProposition',
  'shortTermBusinessGoals',
] as const

