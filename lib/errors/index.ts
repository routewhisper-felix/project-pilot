/**
 * Error classes and utilities
 */

import type { AppErrorOptions, ErrorCode, ErrorContext } from './types'

export class AppError extends Error {
  readonly code: ErrorCode
  readonly context?: ErrorContext
  readonly statusCode: number
  readonly cause?: Error

  constructor(options: AppErrorOptions) {
    super(options.message)
    this.name = this.constructor.name
    this.code = options.code
    this.context = options.context
    this.statusCode = options.statusCode ?? 500
    this.cause = options.cause

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor)
    }
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      context: this.context,
      ...(this.cause && { cause: this.cause.message }),
    }
  }
}

export class ValidationError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super({
      code: 'VALIDATION_ERROR',
      message,
      context,
      statusCode: 400,
    })
  }
}

export class StorageError extends AppError {
  constructor(message: string, cause?: Error, context?: ErrorContext) {
    super({
      code: 'STORAGE_ERROR',
      message,
      cause,
      context,
      statusCode: 500,
    })
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super({
      code: 'NOT_FOUND',
      message,
      context,
      statusCode: 404,
    })
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super({
      code: 'UNAUTHORIZED',
      message,
      context,
      statusCode: 401,
    })
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super({
      code: 'FORBIDDEN',
      message,
      context,
      statusCode: 403,
    })
  }
}

export class InternalError extends AppError {
  constructor(message: string, cause?: Error, context?: ErrorContext) {
    super({
      code: 'INTERNAL_ERROR',
      message,
      cause,
      context,
      statusCode: 500,
    })
  }
}

export class NetworkError extends AppError {
  constructor(message: string, cause?: Error, context?: ErrorContext) {
    super({
      code: 'NETWORK_ERROR',
      message,
      cause,
      context,
      statusCode: 503,
    })
  }
}

export class TimeoutError extends AppError {
  constructor(message: string, context?: ErrorContext) {
    super({
      code: 'TIMEOUT_ERROR',
      message,
      context,
      statusCode: 504,
    })
  }
}

/**
 * Check if an error is an instance of AppError
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError
}

/**
 * Convert unknown error to AppError
 */
export function toAppError(error: unknown, defaultMessage = 'An unexpected error occurred'): AppError {
  if (isAppError(error)) {
    return error
  }

  if (error instanceof Error) {
    return new InternalError(defaultMessage, error)
  }

  return new InternalError(defaultMessage, undefined, { originalError: error })
}

