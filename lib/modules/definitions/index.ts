/**
 * Module definitions index
 * 
 * Exports all module definitions for easy importing.
 */

import { businessSummaryDefinition } from './business-summary.definition'
import { brandToneGuideDefinition } from './brand-tone-guide.definition'
import { personaGenerationDefinition } from './persona-generation.definition'
import { marketAnalysisDefinition } from './market-analysis.definition'
import type { ModuleType } from '../types'

export const MODULE_DEFINITIONS = {
  'business-summary': businessSummaryDefinition,
  'brand-tone-guide': brandToneGuideDefinition,
  'persona-generation': personaGenerationDefinition,
  'market-analysis': marketAnalysisDefinition,
} as const satisfies Partial<Record<ModuleType, typeof businessSummaryDefinition>>

