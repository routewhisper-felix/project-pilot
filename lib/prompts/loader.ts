import type {
  PromptDefinition,
  PromptLoadOptions,
  VersionSelector,
} from '@/lib/types/prompts'
import type { VersionStatus } from '@/lib/types/prompts'
import {
  getLatestVersion,
  getLatestVersionByStatus,
  sortVersions,
} from './versioning'

/**
 * Prompt loader interface for loading prompts from different sources
 */
export interface PromptSource {
  loadPrompt(
    category: string,
    name: string,
    version: string
  ): Promise<PromptDefinition | null>
  listVersions(category: string, name: string): Promise<string[]>
  listCategories(): Promise<string[]>
  listPrompts(category: string): Promise<string[]>
}

/**
 * File-based prompt loader (for TypeScript modules)
 */
export class FilePromptLoader implements PromptSource {
  private promptCache = new Map<string, PromptDefinition>()

  async loadPrompt(
    category: string,
    name: string,
    version: string
  ): Promise<PromptDefinition | null> {
    const cacheKey = `${category}:${name}:${version}`

    if (this.promptCache.has(cacheKey)) {
      return this.promptCache.get(cacheKey)!
    }

    try {
      // Dynamic import based on version
      const module = await import(`./${category}/${name}/v${version}.ts`)
      const prompt = module.default as PromptDefinition

      if (prompt) {
        this.promptCache.set(cacheKey, prompt)
        return prompt
      }
    } catch (error) {
      // Module not found - version doesn't exist
      return null
    }

    return null
  }

  async listVersions(category: string, name: string): Promise<string[]> {
    // This would need to scan the file system or use a registry
    // For now, we'll use a simple approach with a version registry
    // In a real implementation, this could use fs.readdir or a build-time registry
    return []
  }

  async listCategories(): Promise<string[]> {
    return [
      'researcher',
      'validator',
      'gap-filler',
      'planner',
      'thinker',
      'executor',
      'competitive-analysis',
      'market-research',
      'synthesizer',
    ]
  }

  async listPrompts(category: string): Promise<string[]> {
    // Would scan the category directory
    return []
  }
}

/**
 * Load a prompt with version selection logic
 */
export async function loadPrompt(
  source: PromptSource,
  category: string,
  name: string,
  options: PromptLoadOptions = {}
): Promise<PromptDefinition | null> {
  const selector = options.selector

  if (!selector) {
    // Default: load latest stable version
    const versions = await source.listVersions(category, name)
    if (versions.length === 0) {
      return null
    }

    const latest = getLatestVersion(versions)
    if (!latest) {
      return null
    }

    return source.loadPrompt(category, name, latest)
  }

  // Specific version requested
  if (selector.version) {
    const prompt = await source.loadPrompt(category, name, selector.version)
    if (prompt || !options.fallbackToLatest) {
      return prompt
    }

    // Fallback to latest if version not found
    const versions = await source.listVersions(category, name)
    const latest = getLatestVersion(versions)
    return latest ? source.loadPrompt(category, name, latest) : null
  }

  // Multiple versions requested (for comparison)
  if (selector.versions && selector.versions.length > 0) {
    // Return the first version (comparison logic handled elsewhere)
    return source.loadPrompt(category, name, selector.versions[0])
  }

  // Status-based selection
  if (selector.status) {
    const versions = await source.listVersions(category, name)
    // Would need to load metadata to filter by status
    // For now, fall through to latest
  }

  // Use latest
  if (selector.useLatest) {
    const versions = await source.listVersions(category, name)
    const latest = getLatestVersion(versions)
    return latest ? source.loadPrompt(category, name, latest) : null
  }

  // Default: latest stable
  const versions = await source.listVersions(category, name)
  const latest = getLatestVersion(versions)
  return latest ? source.loadPrompt(category, name, latest) : null
}

/**
 * Load multiple versions of a prompt for comparison
 */
export async function loadPromptVersions(
  source: PromptSource,
  category: string,
  name: string,
  versions: string[]
): Promise<PromptDefinition[]> {
  const prompts = await Promise.all(
    versions.map((version) => source.loadPrompt(category, name, version))
  )

  return prompts.filter((p): p is PromptDefinition => p !== null)
}

/**
 * Default prompt loader instance
 */
export const defaultPromptLoader = new FilePromptLoader()

