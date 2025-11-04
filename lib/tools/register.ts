/**
 * Register all available tools
 */

import { registerResearchTools } from './research'
import { registerValidationTools } from './validation'
import { registerContentTools } from './content'

/**
 * Register all tools in the system
 * Call this during application initialization
 */
export function registerAllTools(): void {
  registerResearchTools()
  registerValidationTools()
  registerContentTools()
}

