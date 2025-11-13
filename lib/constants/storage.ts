/**
 * Storage-related constants
 */

export const STORAGE_KEYS = {
  MAIN: 'projectpilot_storage',
  CONFIG: 'projectpilot_storage_config',
  WIZARD: 'projectpilot_wizard_data',
  DEFAULT_USER_ID: 'projectpilot_default_user_id',
} as const

export const STORAGE_VERSION = '1.0.0'

export const DEFAULT_USER_ID = 'default-user'

export const STORAGE_MODES = {
  LOCAL_STORAGE: 'localStorage',
  DATABASE: 'database',
  DUAL: 'dual',
} as const

export type StorageMode = typeof STORAGE_MODES[keyof typeof STORAGE_MODES]

