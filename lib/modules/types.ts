/**
 * Module type definitions
 * 
 * Defines types for extensible modules that can be added to businesses.
 */

import { z } from 'zod'

export type ModuleType = 'persona-generation' | 'brand-tone-guide' | 'market-analysis' | string

export type ModuleStatus = 'pending' | 'in-progress' | 'completed' | 'error'

export type ModuleData = Record<string, unknown>

/**
 * Base schema for all module data
 * Individual modules can extend this with specific fields
 */
const baseModuleDataSchema = z.object({
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

/**
 * Schema for persona generation module data
 */
const personaGenerationSchema = baseModuleDataSchema.extend({
  personas: z.array(z.object({
    name: z.string(),
    age: z.number().optional(),
    occupation: z.string().optional(),
    goals: z.array(z.string()).optional(),
    painPoints: z.array(z.string()).optional(),
  })).optional(),
})

/**
 * Schema for brand tone guide module data
 */
const brandToneGuideSchema = baseModuleDataSchema.extend({
  brandValues: z.array(z.string()).optional(),
  tone: z.string().optional(),
  voice: z.string().optional(),
  guidelines: z.string().optional(),
})

/**
 * Schema for market analysis module data
 */
const marketAnalysisSchema = baseModuleDataSchema.extend({
  targetMarket: z.string().optional(),
  competitors: z.array(z.string()).optional(),
  marketSize: z.string().optional(),
  trends: z.array(z.string()).optional(),
})

export interface ModuleDefinition {
  type: ModuleType
  name: string
  description: string
  schema: z.ZodSchema
  icon?: string
  category?: string
}

// Module definitions for known modules
export const MODULE_DEFINITIONS: Partial<Record<ModuleType, ModuleDefinition>> = {
  'persona-generation': {
    type: 'persona-generation',
    name: 'Persona Generation',
    description: 'Generate detailed customer personas based on your business information',
    schema: personaGenerationSchema,
    icon: '👤',
    category: 'Customer',
  },
  'brand-tone-guide': {
    type: 'brand-tone-guide',
    name: 'Brand & Tone Guide',
    description: 'Create a comprehensive brand and tone guide for your business',
    schema: brandToneGuideSchema,
    icon: '🎨',
    category: 'Brand',
  },
  'market-analysis': {
    type: 'market-analysis',
    name: 'Market Analysis',
    description: 'Analyze your target market and competitive landscape',
    schema: marketAnalysisSchema,
    icon: '📊',
    category: 'Market',
  },
}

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

