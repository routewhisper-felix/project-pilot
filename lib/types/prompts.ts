/**
 * Prompt versioning and management types
 */

export type VersionStatus = 'stable' | 'beta' | 'experimental' | 'deprecated'

export interface PromptVersion {
  version: string
  status: VersionStatus
  createdAt: string
  description?: string
  author?: string
  changelog?: string
}

export interface PromptMetadata {
  name: string
  category: string
  versions: PromptVersion[]
  latestStable?: string
  latestBeta?: string
  latestExperimental?: string
}

export interface PromptDefinition {
  id: string
  name: string
  category: string
  version: string
  content: string
  metadata: PromptVersion
  dependencies?: string[]
}

export interface VersionSelector {
  version?: string
  versions?: string[]
  status?: VersionStatus
  useLatest?: boolean
}

export interface PromptLoadOptions {
  selector?: VersionSelector
  fallbackToLatest?: boolean
}

