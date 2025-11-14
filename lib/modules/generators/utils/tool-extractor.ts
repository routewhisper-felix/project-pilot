/**
 * Tool result extraction utilities
 * 
 * Provides shared functions for extracting tool results from AI agent steps.
 */

/**
 * Generic step type from AI SDK
 * This matches the structure returned by ToolLoopAgent.generate()
 */
interface ToolCall {
  toolName: string
  result?: unknown
}

interface Step {
  toolCalls?: ToolCall[]
}

/**
 * Extract a tool result from agent steps
 * 
 * Searches through steps in reverse order (most recent first) to find
 * the result of a specific tool call.
 * 
 * @param steps - Array of steps from the agent
 * @param toolName - Name of the tool to find
 * @param resultKey - Key in the result object to extract (optional, if result is an object)
 * @returns The extracted result value, or undefined if not found
 * 
 * @example
 * ```typescript
 * // Extract guide from synthesizeGuide tool
 * const guide = extractToolResult<string>(result.steps, 'synthesizeGuide', 'guide')
 * 
 * // Extract markdown from synthesizeDocument tool
 * const markdown = extractToolResult<string>(result.steps, 'synthesizeDocument', 'markdown')
 * ```
 */
export function extractToolResult<T>(
  steps: Step[] | undefined,
  toolName: string,
  resultKey?: string
): T | undefined {
  if (!steps || steps.length === 0) {
    return undefined
  }

  // Search in reverse order (most recent first)
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i]
    if (!step.toolCalls || step.toolCalls.length === 0) {
      continue
    }

    for (const toolCall of step.toolCalls) {
      if (toolCall.toolName === toolName && toolCall.result) {
        // If resultKey is provided, extract from object
        if (resultKey) {
          if (
            typeof toolCall.result === 'object' &&
            toolCall.result !== null &&
            resultKey in toolCall.result
          ) {
            const value = (toolCall.result as Record<string, unknown>)[resultKey]
            if (value !== undefined && value !== null) {
              return value as T
            }
          }
        } else {
          // Return result directly if no key specified
          return toolCall.result as T
        }
      }
    }
  }

  return undefined
}

/**
 * Extract a string result from a tool call
 * 
 * Convenience function for extracting string results with validation.
 * 
 * @param steps - Array of steps from the agent
 * @param toolName - Name of the tool to find
 * @param resultKey - Key in the result object to extract
 * @returns The extracted string, or undefined if not found or empty
 */
export function extractStringResult(
  steps: Step[] | undefined,
  toolName: string,
  resultKey: string
): string | undefined {
  const result = extractToolResult<string>(steps, toolName, resultKey)
  if (result && typeof result === 'string' && result.trim().length > 0) {
    return result
  }
  return undefined
}

