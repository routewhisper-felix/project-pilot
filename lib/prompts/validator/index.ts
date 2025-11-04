/**
 * Validator Agent prompts
 * 
 * This module exports versioned prompts for the Validator agent
 */

// Version registry - tracks all available versions
export const VERSIONS = ['1.0.0'] as const

export type ValidatorPromptVersion = (typeof VERSIONS)[number]

/**
 * Load a specific version of the validator prompt
 */
export async function loadValidatorPrompt(version: ValidatorPromptVersion) {
  switch (version) {
    case '1.0.0':
      return (await import('./v1.0.0')).default
    default:
      throw new Error(`Unknown validator prompt version: ${version}`)
  }
}

/**
 * Get the latest version
 */
export function getLatestVersion(): ValidatorPromptVersion {
  return VERSIONS[VERSIONS.length - 1]
}

