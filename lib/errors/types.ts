/**
 * Error type definitions
 */

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'STORAGE_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'

export interface ErrorContext {
  [key: string]: unknown
}

export interface AppErrorOptions {
  code: ErrorCode
  message: string
  cause?: Error
  context?: ErrorContext
  statusCode?: number
}

