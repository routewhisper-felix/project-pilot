/**
 * Overview cache utilities
 * 
 * Manages field-level caching of enhanced overview data.
 */

import type { MustFields } from '@/lib/wizard/templates'
import type { CachedEnhancedData, EnhancedFieldData } from './types'
import { getFieldHash } from './diff'

/**
 * Check if enhanced data exists and is valid for a field
 */
export function hasCachedFieldData(
  fieldName: keyof MustFields,
  wizardData: Partial<MustFields>,
  cachedData: CachedEnhancedData | null
): boolean {
  if (!cachedData) return false

  const fieldCache = cachedData[fieldName]
  if (!fieldCache) return false

  const currentHash = getFieldHash(fieldName, wizardData)
  return fieldCache.hash === currentHash
}

/**
 * Get cached enhanced data for a field
 */
export function getCachedFieldData(
  fieldName: keyof MustFields,
  cachedData: CachedEnhancedData | null
): EnhancedFieldData | null {
  if (!cachedData) return null

  const fieldCache = cachedData[fieldName]
  if (!fieldCache) return null

  return fieldCache.data as EnhancedFieldData
}

/**
 * Get all cached field data
 */
export function getAllCachedFieldData(cachedData: CachedEnhancedData | null): CachedEnhancedData {
  return cachedData || {}
}

/**
 * Update cached data for a specific field
 */
export function updateCachedFieldData(
  fieldName: keyof MustFields,
  wizardData: Partial<MustFields>,
  enhancedData: EnhancedFieldData,
  existingCache: CachedEnhancedData | null
): CachedEnhancedData {
  const hash = getFieldHash(fieldName, wizardData)
  const now = new Date().toISOString()

  const updated: CachedEnhancedData = {
    ...(existingCache || {}),
    [fieldName]: {
      hash,
      data: enhancedData,
      createdAt: now,
    },
  }

  return updated
}

/**
 * Update cached data for multiple fields
 */
export function updateCachedFieldDataMultiple(
  updates: Array<{
    fieldName: keyof MustFields
    wizardData: Partial<MustFields>
    enhancedData: EnhancedFieldData
  }>,
  existingCache: CachedEnhancedData | null
): CachedEnhancedData {
  let updated = existingCache || {}

  for (const { fieldName, wizardData, enhancedData } of updates) {
    updated = updateCachedFieldData(fieldName, wizardData, enhancedData, updated)
  }

  return updated
}

/**
 * Get fields that need regeneration
 */
export function getFieldsNeedingRegeneration(
  wizardData: Partial<MustFields>,
  cachedData: CachedEnhancedData | null
): Array<keyof MustFields> {
  const fields: Array<keyof MustFields> = [
    'businessOrOfferingName',
    'targetMarket',
    'coreCustomerNeedOrDesire',
    'valueProposition',
    'shortTermBusinessGoals',
  ]

  const needsRegeneration: Array<keyof MustFields> = []

  for (const field of fields) {
    if (!hasCachedFieldData(field, wizardData, cachedData)) {
      needsRegeneration.push(field)
    }
  }

  return needsRegeneration
}

