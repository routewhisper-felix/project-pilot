/**
 * Tool documentation
 */

import type { ToolDocumentation } from './index'
import { getAllTools } from '@/lib/tools'

/**
 * Get documentation for all tools
 */
export function getToolDocumentation(): ToolDocumentation[] {
  const tools = getAllTools()

  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    category: tool.category,
    parameters: tool.parameters._def || {},
    returns: 'ToolExecutionResult',
    examples: [
      {
        input: {},
        output: {
          success: true,
          data: {},
        },
      },
    ],
  }))
}

/**
 * Get documentation for tools by category
 */
export function getToolDocumentationByCategory(
  category: string
): ToolDocumentation[] {
  return getToolDocumentation().filter((tool) => tool.category === category)
}

/**
 * Get documentation for a specific tool
 */
export function getToolDocumentationByName(
  name: string
): ToolDocumentation | undefined {
  return getToolDocumentation().find((tool) => tool.name === name)
}

