/**
 * Tool registry and management
 */

import type { RegisteredTool, ToolSchema } from './types'
import type { ToolCategory } from '@/lib/types/tools'

class ToolRegistry {
  private tools = new Map<string, RegisteredTool>()

  /**
   * Register a tool
   */
  register(tool: RegisteredTool): void {
    this.tools.set(tool.name, tool)
  }

  /**
   * Get a tool by name
   */
  get(name: string): RegisteredTool | undefined {
    return this.tools.get(name)
  }

  /**
   * Get all tools
   */
  getAll(): RegisteredTool[] {
    return Array.from(this.tools.values())
  }

  /**
   * Get tools by category
   */
  getByCategory(category: ToolCategory): RegisteredTool[] {
    return this.getAll().filter((tool) => tool.category === category)
  }

  /**
   * Check if a tool exists
   */
  has(name: string): boolean {
    return this.tools.has(name)
  }

  /**
   * Get tool names
   */
  getNames(): string[] {
    return Array.from(this.tools.keys())
  }
}

/**
 * Global tool registry instance
 */
export const toolRegistry = new ToolRegistry()

let toolsInitialized = false

/**
 * Initialize tools lazily (breaks circular dependency)
 * Uses synchronous require() to ensure tools are available immediately
 */
function ensureToolsInitialized(): void {
  if (toolsInitialized || typeof window !== 'undefined') {
    return
  }
  // Synchronous require to break circular dependency
  // This works because require() is synchronous and happens after module evaluation
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const initModule = require('./init')
  initModule.initializeTools()
  toolsInitialized = true
}

/**
 * Register a tool
 */
export function registerTool(tool: RegisteredTool): void {
  toolRegistry.register(tool)
}

/**
 * Get a tool by name
 */
export function getTool(name: string): RegisteredTool | undefined {
  return toolRegistry.get(name)
}

/**
 * Get all tools
 */
export function getAllTools(): RegisteredTool[] {
  ensureToolsInitialized()
  return toolRegistry.getAll()
}

/**
 * Get tools by category
 */
export function getToolsByCategory(category: ToolCategory) {
  ensureToolsInitialized()
  return toolRegistry.getByCategory(category)
}

/**
 * Export tool schemas for AI SDK
 */
export function getToolSchemas() {
  return getAllTools().map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))
}

