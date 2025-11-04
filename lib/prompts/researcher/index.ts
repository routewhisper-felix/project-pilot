/**
 * Product Researcher prompts
 * 
 * This module exports versioned prompts for the Dynamic Product Researcher agent
 */

// Version registry - tracks all available versions
export const VERSIONS = ['1.0.0'] as const

export type ResearcherPromptVersion = (typeof VERSIONS)[number]

/**
 * Load a specific version of the researcher prompt
 */
export async function loadResearcherPrompt(
  version: ResearcherPromptVersion
) {
  switch (version) {
    case '1.0.0':
      return (await import('./v1.0.0')).default
    default:
      throw new Error(`Unknown researcher prompt version: ${version}`)
  }
}

/**
 * Get the latest version
 */
export function getLatestVersion(): ResearcherPromptVersion {
  return VERSIONS[VERSIONS.length - 1]
}

