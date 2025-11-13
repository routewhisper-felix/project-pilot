/**
 * Market Research prompt loader
 */

import type { PromptDefinition } from '@/lib/types/prompts'
import v1_0_0 from './v1.0.0'

export async function loadMarketResearchPrompt(
  version: '1.0.0' = '1.0.0'
): Promise<PromptDefinition> {
  switch (version) {
    case '1.0.0':
      return v1_0_0
    default:
      throw new Error(`Market Research prompt version ${version} not found`)
  }
}

