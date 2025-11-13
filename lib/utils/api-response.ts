/**
 * Standardized API response utilities
 */

import type { AppError } from '@/lib/errors'
import { toAppError } from '@/lib/errors'
import { logger } from '@/lib/errors/logger'

export interface ApiSuccessResponse<T = unknown> {
  success: true
  data: T
  message?: string
}

export interface ApiErrorResponse {
  success: false
  error: string
  code?: string
  errors?: Record<string, string>
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse

/**
 * Create a successful API response
 * 
 * @param data - The response data
 * @param message - Optional success message
 * @param status - HTTP status code (default: 200)
 * @returns Response object with success payload
 */
export function successResponse<T>(
  data: T,
  message?: string,
  status = 200
): Response {
  const response: ApiSuccessResponse<T> = {
    success: true,
    data,
    ...(message && { message }),
  }

  return new Response(JSON.stringify(response), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Create an error API response
 * 
 * @param error - The error object or message
 * @param defaultMessage - Default error message if error cannot be parsed
 * @param status - Optional HTTP status code override
 * @returns Response object with error payload
 */
export function errorResponse(
  error: unknown,
  defaultMessage = 'An error occurred',
  status?: number
): Response {
  const appError = toAppError(error, defaultMessage)
  const statusCode = status ?? appError.statusCode

  logger.error('API error', appError, {
    statusCode,
    code: appError.code,
  })

  const response: ApiErrorResponse = {
    success: false,
    error: appError.message,
    code: appError.code,
    ...(appError.context && { errors: appError.context as Record<string, string> }),
  }

  return new Response(JSON.stringify(response), {
    status: statusCode,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Create a validation error response
 * 
 * @param errors - Record of field names to error messages
 * @param message - General validation error message
 * @returns Response object with validation error payload (400 status)
 */
export function validationErrorResponse(
  errors: Record<string, string>,
  message = 'Validation failed'
): Response {
  const response: ApiErrorResponse = {
    success: false,
    error: message,
    code: 'VALIDATION_ERROR',
    errors,
  }

  return new Response(JSON.stringify(response), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Handle API route errors with proper logging and response
 * 
 * Converts unknown errors to AppError, logs them, and returns a standardized error response.
 * 
 * @param error - The error to handle
 * @param defaultMessage - Default error message if error cannot be parsed
 * @returns Response object with error payload
 */
export function handleApiError(error: unknown, defaultMessage = 'An error occurred'): Response {
  return errorResponse(error, defaultMessage)
}

