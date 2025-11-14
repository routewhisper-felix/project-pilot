/**
 * Error extraction utilities
 * 
 * Provides standardized functions for extracting error information
 * from various error types for consistent error handling.
 */

/**
 * Standardized error information structure
 */
export interface ErrorInfo {
  message: string
  name: string
  code?: string
  context?: unknown
  stack?: string
}

/**
 * Extract error information from an unknown error type
 * 
 * Handles various error formats including:
 * - Error instances
 * - String errors
 * - Objects with error-like properties
 * - StorageError with code and context
 * 
 * @param error - The error to extract information from
 * @returns Standardized error information
 */
export function extractErrorInfo(error: unknown): ErrorInfo {
  // Handle Error instances
  if (error instanceof Error) {
    const errorInfo: ErrorInfo = {
      message: error.message || 'Error occurred',
      name: error.name || 'Error',
      stack: error.stack,
    }

    // Check for StorageError-like properties (code and context)
    if ('code' in error) {
      errorInfo.code = String(error.code)
    }

    if ('context' in error) {
      errorInfo.context = error.context
    }

    return errorInfo
  }

  // Handle string errors
  if (typeof error === 'string') {
    return {
      message: error,
      name: 'Error',
    }
  }

  // Handle objects with error-like properties
  if (typeof error === 'object' && error !== null) {
    const errorObj = error as Record<string, unknown>

    return {
      message:
        (errorObj.message as string) ||
        (errorObj.error as string) ||
        String(error) ||
        'Unknown error',
      name: (errorObj.name as string) || 'Error',
      code: errorObj.code ? String(errorObj.code) : undefined,
      context: errorObj.context,
      stack: errorObj.stack as string | undefined,
    }
  }

  // Fallback for unknown types
  return {
    message: String(error) || 'Unknown error',
    name: 'UnknownError',
  }
}

