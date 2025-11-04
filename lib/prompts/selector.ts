import type { VersionSelector } from '@/lib/types/prompts'

/**
 * Version selection logic for prompts
 * Supports selection via query params, headers, cookies, and session
 */

export interface VersionSelectionContext {
  queryParams?: Record<string, string>
  headers?: Headers
  cookies?: Record<string, string>
  session?: { promptVersion?: string }
}

/**
 * Extract version selector from request context
 */
export function extractVersionSelector(
  context: VersionSelectionContext
): VersionSelector {
  const selector: VersionSelector = {}

  // Check query parameters
  if (context.queryParams) {
    const versionParam = context.queryParams.promptVersion
    const versionsParam = context.queryParams.promptVersions

    if (versionParam) {
      selector.version = versionParam
    }

    if (versionsParam) {
      selector.versions = versionsParam.split(',').map((v) => v.trim())
    }

    if (context.queryParams.useLatest === 'true') {
      selector.useLatest = true
    }
  }

  // Check headers
  if (context.headers) {
    const headerVersion = context.headers.get('x-prompt-version')
    if (headerVersion && !selector.version) {
      selector.version = headerVersion
    }

    const headerVersions = context.headers.get('x-prompt-versions')
    if (headerVersions && !selector.versions) {
      selector.versions = headerVersions.split(',').map((v) => v.trim())
    }
  }

  // Check cookies
  if (context.cookies) {
    const cookieVersion = context.cookies['prompt-version']
    if (cookieVersion && !selector.version && !selector.versions) {
      selector.version = cookieVersion
    }
  }

  // Check session
  if (context.session?.promptVersion && !selector.version && !selector.versions) {
    selector.version = context.session.promptVersion
  }

  return selector
}

/**
 * Create version selection context from Next.js Request
 */
export function createVersionContext(
  request: Request,
  cookies?: Record<string, string>,
  session?: { promptVersion?: string }
): VersionSelectionContext {
  const url = new URL(request.url)
  const queryParams: Record<string, string> = {}

  url.searchParams.forEach((value, key) => {
    queryParams[key] = value
  })

  return {
    queryParams,
    headers: request.headers,
    cookies,
    session,
  }
}

/**
 * Check if selector requests version comparison
 */
export function isComparisonRequest(selector: VersionSelector): boolean {
  return selector.versions !== undefined && selector.versions.length > 1
}

