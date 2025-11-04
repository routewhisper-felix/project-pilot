/**
 * Planner prompt loader
 */

// Version registry - tracks all available versions
export const VERSIONS = ['1.0.0'] as const

export type PlannerPromptVersion = (typeof VERSIONS)[number]

/**
 * Load a specific version of the planner prompt
 */
export async function loadPlannerPrompt(
  version: PlannerPromptVersion = '1.0.0'
) {
  switch (version) {
    case '1.0.0':
      return (await import('./v1.0.0')).default
    default:
      throw new Error(`Unknown planner prompt version: ${version}`)
  }
}

/**
 * Get the latest version
 */
export function getLatestVersion(): PlannerPromptVersion {
  return VERSIONS[VERSIONS.length - 1]
}

