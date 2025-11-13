/**
 * Wizard types and interfaces
 */

import type { MustFields } from './templates'

export type WizardStep = keyof MustFields

export const WIZARD_STEPS: WizardStep[] = [
  'businessOrOfferingName',
  'targetMarket',
  'coreCustomerNeedOrDesire',
  'valueProposition',
  'shortTermBusinessGoals',
]

export interface WizardState {
  currentStep: number
  data: Partial<MustFields>
  completed: boolean
  lastUpdated: string
}

export interface WizardStorage {
  wizard: WizardState
}

export const WIZARD_STORAGE_KEY = 'projectpilot_wizard_data'

export interface PresetSuggestion {
  text: string
  id: string
}

export interface TextImprovementRequest {
  text: string
  field: WizardStep
  context?: Partial<MustFields>
}

export interface TextImprovementResponse {
  improvedText: string
  suggestions?: string[]
}

export interface DocumentExtractionRequest {
  document: string
}

export interface DocumentExtractionResponse {
  extractedData: Partial<MustFields>
  confidence: Record<keyof MustFields, number>
  summary: string
  error?: string
}

export interface AIResearchRequest {
  field: WizardStep
  context?: Partial<MustFields>
  userQuestion?: string
}

export interface ReasoningStep {
  step: number
  title: string
  content: string
}

export interface AIResearchResponse {
  reasoningChain: ReasoningStep[]
  researchFindings: string
  recommendation: string
  confidence: number
  field: WizardStep
}

