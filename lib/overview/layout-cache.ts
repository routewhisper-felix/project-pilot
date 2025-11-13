/**
 * Layout cache utilities
 * 
 * Manages caching of LLM-generated layout specifications.
 */

import type { MustFields } from '@/lib/wizard/templates'
import type { CachedLayout, LayoutSpec } from './types'
import { getLayoutHash } from './diff'

/**
 * Check if cached layout exists and is valid
 */
export function hasCachedLayout(
  wizardData: Partial<MustFields>,
  cachedLayout: CachedLayout | null
): boolean {
  if (!cachedLayout) return false

  const currentHash = getLayoutHash(wizardData)
  return cachedLayout.hash === currentHash
}

/**
 * Get cached layout
 */
export function getCachedLayout(cachedLayout: CachedLayout | null): LayoutSpec | null {
  if (!cachedLayout) return null
  return cachedLayout.layout
}

/**
 * Create cached layout structure
 */
export function createCachedLayout(wizardData: Partial<MustFields>, layout: LayoutSpec): CachedLayout {
  const hash = getLayoutHash(wizardData)
  const now = new Date().toISOString()

  return {
    hash,
    layout,
    createdAt: now,
  }
}

/**
 * Check if layout needs regeneration
 */
export function needsLayoutRegeneration(
  wizardData: Partial<MustFields>,
  cachedLayout: CachedLayout | null
): boolean {
  return !hasCachedLayout(wizardData, cachedLayout)
}

