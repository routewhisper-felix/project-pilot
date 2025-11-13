/**
 * Common utility types
 */

/**
 * Make specific properties of a type optional
 */
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

/**
 * Make specific properties of a type required
 */
export type RequiredBy<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>

/**
 * Extract the value type from a record
 */
export type ValueOf<T> = T[keyof T]

/**
 * Deep partial type
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

/**
 * Non-nullable type
 */
export type NonNullable<T> = T extends null | undefined ? never : T

/**
 * Async function type
 */
export type AsyncFunction<T extends unknown[] = [], R = unknown> = (...args: T) => Promise<R>

/**
 * Function that may return a promise
 */
export type MaybeAsyncFunction<T extends unknown[] = [], R = unknown> = (...args: T) => R | Promise<R>

