/**
 * Guide content cleaning utilities
 * 
 * Provides shared functions for cleaning AI-generated guide content by removing
 * unwanted titles, follow-up patterns, and closing statements.
 */

/**
 * Follow-up patterns that indicate the AI is asking follow-up questions or offering additional services
 */
const FOLLOW_UP_PATTERNS = [
  /If you'd like, I can:/i,
  /Which would you like next\?/i,
  /Would you like me to/i,
  /I can also/i,
  /Let me know if/i,
  /Do you want/i,
  /Should I/i,
  /Which next deliverable would you like/i,
  /I have completed.*Which next deliverable/i,
  /---\s*$/m, // Markdown separator followed by follow-up
] as const

/**
 * Title patterns that should be removed from the start of guides
 */
const TITLE_PATTERNS = [
  /^#\s+[^\n]+\n*/m, // H1 markdown heading
  /^[^\n]*Brand Voice.*Tone Guide[^\n]*\n*/i,
  /^[^\n]*Brand & Tone Guide[^\n]*\n*/i,
  /^[^\n]*—[^\n]*Guide[^\n]*\n*/i,
] as const

/**
 * Closing statement patterns that should be removed from the end of guides
 */
const CLOSING_PATTERNS = [
  /\n*End of guide\.?\s*$/i,
  /\n*---\s*End[^\n]*\s*$/i,
  /\n*\[End of guide\]\s*$/i,
] as const

/**
 * Remove title prefixes from guide content
 * 
 * Removes H1 headings and common title patterns that appear at the start of guides.
 * 
 * @param guide - The guide content to clean
 * @returns Guide content with titles removed
 */
export function removeTitlePrefixes(guide: string): string {
  let cleaned = guide

  for (const pattern of TITLE_PATTERNS) {
    cleaned = cleaned.replace(pattern, '')
  }

  return cleaned
}

/**
 * Remove follow-up patterns from guide content
 * 
 * Removes text that appears after common follow-up question patterns,
 * which indicate the AI is asking what to do next rather than providing content.
 * 
 * @param guide - The guide content to clean
 * @returns Guide content with follow-up patterns removed
 */
export function removeFollowUpPatterns(guide: string): string {
  let cleaned = guide

  for (const pattern of FOLLOW_UP_PATTERNS) {
    const match = cleaned.match(pattern)
    if (match && match.index !== undefined) {
      cleaned = cleaned.substring(0, match.index).trim()
      break
    }
  }

  // Remove any trailing questions or offers
  cleaned = cleaned.replace(/\n\n---\s*$.*$/s, '').trim()

  return cleaned
}

/**
 * Remove closing statements from guide content
 * 
 * Removes common closing statements like "End of guide" that appear at the end.
 * 
 * @param guide - The guide content to clean
 * @returns Guide content with closing statements removed
 */
export function removeClosingStatements(guide: string): string {
  let cleaned = guide

  for (const pattern of CLOSING_PATTERNS) {
    cleaned = cleaned.replace(pattern, '')
  }

  return cleaned
}

/**
 * Clean guide content by removing all unwanted elements
 * 
 * Applies all cleaning functions in the correct order:
 * 1. Remove title prefixes
 * 2. Remove closing statements
 * 3. Remove follow-up patterns
 * 
 * @param guide - The guide content to clean
 * @returns Fully cleaned guide content
 */
export function cleanGuideContent(guide: string): string {
  let cleaned = guide

  // Step 1: Remove title prefixes
  cleaned = removeTitlePrefixes(cleaned)

  // Step 2: Remove closing statements
  cleaned = removeClosingStatements(cleaned)

  // Step 3: Remove follow-up patterns (this should be last as it can truncate content)
  cleaned = removeFollowUpPatterns(cleaned)

  return cleaned.trim()
}

