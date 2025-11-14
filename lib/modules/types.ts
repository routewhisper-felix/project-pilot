/**
 * Module type definitions
 * 
 * Defines types for extensible modules that can be added to businesses.
 */

import { z } from 'zod'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { MODULE_DEFINITIONS as DEFINITIONS } from './definitions'

export type ModuleType = 'business-summary' | 'persona-generation' | 'brand-tone-guide' | 'market-analysis' | string

export type ModuleStatus = 'pending' | 'in-progress' | 'completed' | 'error'

/**
 * Base module data type
 */
export interface BaseModuleData {
  createdAt?: string
  updatedAt?: string
}

/**
 * Business Summary module data
 */
export interface BusinessSummaryData extends BaseModuleData {
  summary?: string
  keyPoints?: string[]
  nextSteps?: string[]
  documentUrl?: string
}

/**
 * Persona Generation module data
 */
export interface PersonaGenerationData extends BaseModuleData {
  personas?: Array<{
    name: string
    age?: number
    occupation?: string
    goals?: string[]
    painPoints?: string[]
  }>
}

/**
 * Brand Tone Guide module data
 */
export interface BrandToneGuideData extends BaseModuleData {
  qualityLevel?: ExportQualityLevel
  metadata?: {
    brand?: string
    version?: string
    date?: string
    owners?: string[]
    audiences?: string[]
  }
  coreVoice?: {
    oneSentence?: string
    pillars?: string[]
    proofAnchors?: string[]
  }
  toneMix?: {
    default?: Record<string, number>
    channels?: Array<{
      channel: string
      toneMix: Record<string, number>
      notes?: string
    }>
  }
  audienceTuning?: Array<{
    persona: string
    needs?: string
    toneShift?: string
    examplePhrases?: string[]
  }>
  voiceTraits?: Array<{
    trait: string
    do: string
    dont: string
  }>
  lexicon?: {
    prefer?: string[]
    avoid?: string[]
    signaturePhrases?: string[]
    valueFrames?: string[]
  }
  styleMechanics?: {
    person?: string
    tense?: string
    sentenceLength?: string
    headlines?: string
    numbers?: string
    jargon?: string
    formatting?: string
    accessibility?: string
    localization?: string
  }
  toneShifts?: Array<{
    situation: string
    useMore: string
    useLess: string
    example?: string
  }>
  examples?: Array<{
    before: string
    after: string
  }>
  microcopy?: {
    buttons?: string[]
    emptyStates?: string[]
    helpText?: string[]
    errorTone?: string
    successToast?: string
  }
  governance?: {
    approvals?: string[]
    updateCadence?: string
    qualityChecks?: string[]
    trainingSet?: string
  }
  implementationNotes?: string
  guide?: string // Full markdown guide document
  // Legacy fields for backward compatibility
  brandValues?: string[]
  tone?: string
  voice?: string
  guidelines?: string
}

/**
 * Market Analysis module data
 */
export interface MarketAnalysisData extends BaseModuleData {
  targetMarket?: string
  competitors?: string[]
  marketSize?: string
  trends?: string[]
}

/**
 * Discriminated union of all module data types
 */
export type ModuleData =
  | ({ type: 'business-summary' } & BusinessSummaryData)
  | ({ type: 'persona-generation' } & PersonaGenerationData)
  | ({ type: 'brand-tone-guide' } & BrandToneGuideData)
  | ({ type: 'market-analysis' } & MarketAnalysisData)
  | ({ type: string } & Record<string, unknown>)

/**
 * Type guard for Business Summary data
 * 
 * Checks if the provided data matches the BusinessSummaryData interface structure.
 * Validates presence of at least one characteristic field.
 * 
 * @param data - The data to check
 * @returns True if data is BusinessSummaryData
 */
export function isBusinessSummaryData(data: unknown): data is BusinessSummaryData {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const obj = data as Record<string, unknown>
  return (
    'summary' in obj ||
    ('keyPoints' in obj && Array.isArray(obj.keyPoints)) ||
    ('nextSteps' in obj && Array.isArray(obj.nextSteps)) ||
    ('documentUrl' in obj && typeof obj.documentUrl === 'string')
  )
}

/**
 * Type guard for Brand Tone Guide data
 * 
 * Checks if the provided data matches the BrandToneGuideData interface structure.
 * Validates presence of at least one characteristic field.
 * 
 * @param data - The data to check
 * @returns True if data is BrandToneGuideData
 */
export function isBrandToneGuideData(data: unknown): data is BrandToneGuideData {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const obj = data as Record<string, unknown>
  return (
    ('guide' in obj && typeof obj.guide === 'string') ||
    ('qualityLevel' in obj && typeof obj.qualityLevel === 'string') ||
    ('metadata' in obj && typeof obj.metadata === 'object') ||
    ('coreVoice' in obj && typeof obj.coreVoice === 'object')
  )
}

/**
 * Type guard for Persona Generation data
 * 
 * Checks if the provided data matches the PersonaGenerationData interface structure.
 * Validates presence of personas array.
 * 
 * @param data - The data to check
 * @returns True if data is PersonaGenerationData
 */
export function isPersonaGenerationData(data: unknown): data is PersonaGenerationData {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const obj = data as Record<string, unknown>
  return 'personas' in obj && Array.isArray(obj.personas)
}

/**
 * Type guard for Market Analysis data
 * 
 * Checks if the provided data matches the MarketAnalysisData interface structure.
 * Validates presence of at least one characteristic field.
 * 
 * @param data - The data to check
 * @returns True if data is MarketAnalysisData
 */
export function isMarketAnalysisData(data: unknown): data is MarketAnalysisData {
  if (typeof data !== 'object' || data === null) {
    return false
  }

  const obj = data as Record<string, unknown>
  return (
    ('targetMarket' in obj && typeof obj.targetMarket === 'string') ||
    ('competitors' in obj && Array.isArray(obj.competitors)) ||
    ('marketSize' in obj && typeof obj.marketSize === 'string') ||
    ('trends' in obj && Array.isArray(obj.trends))
  )
}

export interface ModuleDefinition {
  type: ModuleType
  name: string
  description: string
  schema: z.ZodSchema
  icon?: string
  category?: string
}

/**
 * Props interface for module components
 * 
 * All module components should use this interface to ensure consistency.
 */
export interface ModuleComponentProps {
  module: import('@/lib/storage/types').BusinessModule
  business: import('@/lib/storage/types').Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

// Re-export module definitions
export const MODULE_DEFINITIONS = DEFINITIONS

/**
 * Get module definition by type
 */
export function getModuleDefinition(type: ModuleType): ModuleDefinition | undefined {
  return MODULE_DEFINITIONS[type]
}

/**
 * Check if module type is valid
 */
export function isValidModuleType(type: string): type is ModuleType {
  return type in MODULE_DEFINITIONS || type.length > 0
}

