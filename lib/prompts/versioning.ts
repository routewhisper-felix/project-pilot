import type { PromptVersion, VersionStatus } from '@/lib/types/prompts'

/**
 * Semantic versioning utilities for prompts
 */

export interface ParsedVersion {
  major: number
  minor: number
  patch: number
  prerelease?: string
  build?: string
}

/**
 * Parse a semantic version string
 */
export function parseVersion(version: string): ParsedVersion | null {
  const regex = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?(?:\+([a-zA-Z0-9.-]+))?$/
  const match = version.match(regex)

  if (!match) {
    return null
  }

  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4],
    build: match[5],
  }
}

/**
 * Compare two semantic versions
 * Returns: -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
 */
export function compareVersions(v1: string, v2: string): number {
  const parsed1 = parseVersion(v1)
  const parsed2 = parseVersion(v2)

  if (!parsed1 || !parsed2) {
    throw new Error(`Invalid version format: ${v1} or ${v2}`)
  }

  if (parsed1.major !== parsed2.major) {
    return parsed1.major - parsed2.major
  }

  if (parsed1.minor !== parsed2.minor) {
    return parsed1.minor - parsed2.minor
  }

  if (parsed1.patch !== parsed2.patch) {
    return parsed1.patch - parsed2.patch
  }

  // Handle prerelease versions
  if (parsed1.prerelease && !parsed2.prerelease) {
    return -1
  }

  if (!parsed1.prerelease && parsed2.prerelease) {
    return 1
  }

  if (parsed1.prerelease && parsed2.prerelease) {
    return parsed1.prerelease.localeCompare(parsed2.prerelease)
  }

  return 0
}

/**
 * Check if a version satisfies a range
 * Supports: >=, <=, >, <, =, ^, ~
 */
export function satisfiesVersion(version: string, range: string): boolean {
  const parsed = parseVersion(version)
  if (!parsed) {
    return false
  }

  // Exact match
  if (range === version) {
    return true
  }

  // Greater than or equal
  if (range.startsWith('>=')) {
    const targetVersion = range.slice(2).trim()
    return compareVersions(version, targetVersion) >= 0
  }

  // Less than or equal
  if (range.startsWith('<=')) {
    const targetVersion = range.slice(2).trim()
    return compareVersions(version, targetVersion) <= 0
  }

  // Greater than
  if (range.startsWith('>')) {
    const targetVersion = range.slice(1).trim()
    return compareVersions(version, targetVersion) > 0
  }

  // Less than
  if (range.startsWith('<')) {
    const targetVersion = range.slice(1).trim()
    return compareVersions(version, targetVersion) < 0
  }

  // Caret range (^1.2.3 = >=1.2.3 <2.0.0)
  if (range.startsWith('^')) {
    const baseVersion = range.slice(1).trim()
    const base = parseVersion(baseVersion)
    if (!base) return false

    return (
      parsed.major === base.major &&
      compareVersions(version, baseVersion) >= 0 &&
      parsed.major < base.major + 1
    )
  }

  // Tilde range (~1.2.3 = >=1.2.3 <1.3.0)
  if (range.startsWith('~')) {
    const baseVersion = range.slice(1).trim()
    const base = parseVersion(baseVersion)
    if (!base) return false

    return (
      parsed.major === base.major &&
      parsed.minor === base.minor &&
      compareVersions(version, baseVersion) >= 0 &&
      parsed.minor < base.minor + 1
    )
  }

  return false
}

/**
 * Sort versions in descending order (newest first)
 */
export function sortVersions(versions: string[]): string[] {
  return [...versions].sort((a, b) => compareVersions(b, a))
}

/**
 * Get the latest version from a list of versions
 */
export function getLatestVersion(versions: string[]): string | null {
  if (versions.length === 0) {
    return null
  }

  const sorted = sortVersions(versions)
  return sorted[0]
}

/**
 * Filter versions by status
 */
export function filterVersionsByStatus(
  versions: PromptVersion[],
  status: VersionStatus
): PromptVersion[] {
  return versions.filter((v) => v.status === status)
}

/**
 * Get the latest version by status
 */
export function getLatestVersionByStatus(
  versions: PromptVersion[],
  status: VersionStatus
): PromptVersion | null {
  const filtered = filterVersionsByStatus(versions, status)
  if (filtered.length === 0) {
    return null
  }

  const sorted = filtered.sort((a, b) =>
    compareVersions(b.version, a.version)
  )

  return sorted[0]
}

/**
 * Validate version format
 */
export function isValidVersion(version: string): boolean {
  return parseVersion(version) !== null
}

