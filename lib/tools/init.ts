/**
 * Initialize all tools
 * 
 * Call this during application startup
 */
import { registerAllTools } from './register'

let initialized = false

/**
 * Initialize the tool system
 * Safe to call multiple times (idempotent)
 */
export function initializeTools(): void {
  if (initialized) {
    return
  }

  registerAllTools()
  initialized = true
}

// Note: Tools are initialized lazily via ensureToolsInitialized() in index.ts
// to avoid circular dependency issues

