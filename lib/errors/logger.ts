/**
 * Structured logging utility
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  context?: Record<string, unknown>
  error?: {
    name: string
    message: string
    stack?: string
    code?: string
  }
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development'
  private minLevel: LogLevel = this.isDevelopment ? 'debug' : 'info'

  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error']
    return levels.indexOf(level) >= levels.indexOf(this.minLevel)
  }

  private formatLog(entry: LogEntry): string {
    const { level, message, timestamp, context, error } = entry
    const parts = [`[${timestamp}] [${level.toUpperCase()}]`, message]

    if (context && Object.keys(context).length > 0) {
      parts.push(`\nContext: ${JSON.stringify(context, null, 2)}`)
    }

    if (error) {
      parts.push(`\nError: ${error.name}: ${error.message}`)
      if (error.stack) {
        parts.push(`\nStack: ${error.stack}`)
      }
      if (error.code) {
        parts.push(`\nCode: ${error.code}`)
      }
    }

    return parts.join(' ')
  }

  private log(level: LogLevel, message: string, context?: Record<string, unknown>, error?: Error): void {
    if (!this.shouldLog(level)) {
      return
    }

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      context,
      error: error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
            ...(error instanceof Error && 'code' in error && { code: String(error.code) }),
          }
        : undefined,
    }

    const formatted = this.formatLog(entry)

    switch (level) {
      case 'debug':
        // eslint-disable-next-line no-console
        console.debug(formatted)
        break
      case 'info':
        // eslint-disable-next-line no-console
        console.info(formatted)
        break
      case 'warn':
        // eslint-disable-next-line no-console
        console.warn(formatted)
        break
      case 'error':
        // eslint-disable-next-line no-console
        console.error(formatted)
        break
    }

    // In production, you might want to send errors to an error reporting service
    // Example: if (level === 'error' && !this.isDevelopment) { sendToErrorService(entry) }
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context)
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context)
  }

  warn(message: string, context?: Record<string, unknown>, error?: Error): void {
    this.log('warn', message, context, error)
  }

  error(message: string, error?: Error, context?: Record<string, unknown>): void {
    this.log('error', message, context, error)
  }
}

export const logger = new Logger()

