/**
 * Storage configuration
 * 
 * Configuration management for storage backends.
 * Loads and saves configuration from localStorage or environment variables.
 */

import { STORAGE_KEYS, STORAGE_MODES } from '@/lib/constants'
import type { StorageMode } from '@/lib/constants'
import { ValidationError } from '@/lib/errors'
import { logger } from '@/lib/errors/logger'

export interface StorageConfig {
  mode: StorageMode
  localStorageKey: string
  databaseUrl?: string
  syncOnWrite: boolean
  syncOnRead: boolean
}

export const defaultStorageConfig: StorageConfig = {
  mode: STORAGE_MODES.LOCAL_STORAGE,
  localStorageKey: STORAGE_KEYS.MAIN,
  syncOnWrite: false,
  syncOnRead: false,
}

const STORAGE_CONFIG_KEY = STORAGE_KEYS.CONFIG

/**
 * Validate storage mode
 */
function validateStorageMode(mode: string): mode is StorageMode {
  return Object.values(STORAGE_MODES).includes(mode as StorageMode)
}

/**
 * Load storage configuration from localStorage or environment
 * 
 * @throws {ValidationError} If configuration is invalid
 */
export function loadStorageConfig(): StorageConfig {
  if (typeof window === 'undefined') {
    // Server-side: use environment variables
    const envMode = process.env.STORAGE_MODE
    const mode = envMode && validateStorageMode(envMode) ? envMode : defaultStorageConfig.mode

    if (envMode && !validateStorageMode(envMode)) {
      logger.warn('Invalid STORAGE_MODE in environment, using default', undefined, {
        provided: envMode,
        default: defaultStorageConfig.mode,
      })
    }

    return {
      ...defaultStorageConfig,
      mode,
      databaseUrl: process.env.DATABASE_URL,
      syncOnWrite: process.env.STORAGE_SYNC_ON_WRITE === 'true',
      syncOnRead: process.env.STORAGE_SYNC_ON_READ === 'true',
    }
  }

  // Client-side: load from localStorage
  const stored = localStorage.getItem(STORAGE_CONFIG_KEY)
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as Partial<StorageConfig>
      const config = { ...defaultStorageConfig, ...parsed }

      // Validate mode
      if (config.mode && !validateStorageMode(config.mode)) {
        logger.warn('Invalid storage mode in config, using default', undefined, {
          provided: config.mode,
          default: defaultStorageConfig.mode,
        })
        config.mode = defaultStorageConfig.mode
      }

      return config
    } catch (error) {
      logger.error('Failed to parse storage config, using default', error instanceof Error ? error : new Error(String(error)))
      return defaultStorageConfig
    }
  }

  return defaultStorageConfig
}

/**
 * Save storage configuration to localStorage
 * 
 * @throws {ValidationError} If configuration is invalid
 */
export function saveStorageConfig(config: Partial<StorageConfig>): void {
  if (typeof window === 'undefined') return

  // Validate mode if provided
  if (config.mode && !validateStorageMode(config.mode)) {
    throw new ValidationError(`Invalid storage mode: ${config.mode}`, {
      provided: config.mode,
      validModes: Object.values(STORAGE_MODES),
    })
  }

  const current = loadStorageConfig()
  const updated = { ...current, ...config }
  localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(updated))
}

/**
 * Get storage mode from configuration
 */
export function getStorageMode(): StorageMode {
  return loadStorageConfig().mode
}

/**
 * Set storage mode
 * 
 * @throws {ValidationError} If mode is invalid
 */
export function setStorageMode(mode: string): void {
  if (!validateStorageMode(mode)) {
    throw new ValidationError(`Invalid storage mode: ${mode}`, {
      provided: mode,
      validModes: Object.values(STORAGE_MODES),
    })
  }
  saveStorageConfig({ mode })
}

