/**
 * API request and response types
 */

import type { MustFields } from '@/lib/wizard/templates'
import type { WizardStep } from '@/lib/wizard/types'

export interface WizardCompleteRequest {
  data: Partial<MustFields>
}

export interface WizardCompleteResponse {
  success: true
  data: Partial<MustFields>
  message: string
}

export interface WizardImproveRequest {
  text: string
  field: WizardStep
  context?: Partial<MustFields>
  focus?: 'clarity' | 'uniqueness' | 'brevity' | 'completeness' | 'all'
}

export interface WizardImproveResponse {
  improvedText: string
  originalText: string
  error?: string
}

export interface WizardSuggestionsRequest {
  field: WizardStep
  context?: Partial<MustFields>
}

export interface WizardSuggestionsResponse {
  suggestions: string[]
}

