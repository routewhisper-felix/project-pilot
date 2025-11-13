/**
 * Wizard data diff utilities
 * 
 * Detects which wizard fields have changed between two states.
 */

import type { MustFields } from '@/lib/wizard/templates'

/**
 * Calculate a simple hash for a value
 */
function calculateHash(value: unknown): string {
  const str = typeof value === 'string' ? value : JSON.stringify(value)
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36)
}

/**
 * Get hash for a specific wizard field
 */
export function getFieldHash(fieldName: keyof MustFields, wizardData: Partial<MustFields>): string {
  const fieldValue = wizardData[fieldName]
  return calculateHash(fieldValue ?? '')
}

/**
 * Get hashes for all wizard fields
 */
export function getAllFieldHashes(wizardData: Partial<MustFields>): Record<keyof MustFields, string> {
  const fields: Array<keyof MustFields> = [
    'businessOrOfferingName',
    'targetMarket',
    'coreCustomerNeedOrDesire',
    'valueProposition',
    'shortTermBusinessGoals',
  ]

  const hashes: Partial<Record<keyof MustFields, string>> = {}
  for (const field of fields) {
    hashes[field] = getFieldHash(field, wizardData)
  }

  return hashes as Record<keyof MustFields, string>
}

/**
 * Detect which fields changed between two wizard data states
 */
export function detectChangedFields(
  oldWizardData: Partial<MustFields> | null,
  newWizardData: Partial<MustFields>
): Array<keyof MustFields> {
  if (!oldWizardData) {
    // All fields are "new" if there's no old data
    return Object.keys(newWizardData) as Array<keyof MustFields>
  }

  const changedFields: Array<keyof MustFields> = []
  const oldHashes = getAllFieldHashes(oldWizardData)
  const newHashes = getAllFieldHashes(newWizardData)

  for (const field of Object.keys(newHashes) as Array<keyof MustFields>) {
    if (oldHashes[field] !== newHashes[field]) {
      changedFields.push(field)
    }
  }

  return changedFields
}

/**
 * Check if a field change requires layout regeneration
 * Some fields are more impactful on layout than others
 */
export function requiresLayoutRegeneration(changedFields: Array<keyof MustFields>): boolean {
  // Business name changes always require layout regeneration (affects hero section)
  if (changedFields.includes('businessOrOfferingName')) {
    return true
  }

  // Multiple field changes likely require layout regeneration
  if (changedFields.length > 1) {
    return true
  }

  // Single field changes might not require layout regeneration
  // But we'll be conservative and regenerate if it's a major field
  const majorFields: Array<keyof MustFields> = ['targetMarket', 'valueProposition']
  if (changedFields.some((field) => majorFields.includes(field))) {
    return true
  }

  // For minor single field changes, we can keep the layout
  return false
}

/**
 * Get hash for layout calculation (all fields combined)
 */
export function getLayoutHash(wizardData: Partial<MustFields>): string {
  const allHashes = getAllFieldHashes(wizardData)
  const combined = Object.entries(allHashes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([field, hash]) => `${field}:${hash}`)
    .join('|')
  return calculateHash(combined)
}

