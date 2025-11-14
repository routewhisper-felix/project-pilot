/**
 * Persona Generation module definition
 */

import { z } from 'zod'
import type { ModuleDefinition } from '../types'
import { baseModuleDataSchema } from './base'

const personaGenerationSchema = baseModuleDataSchema.extend({
  personas: z.array(z.object({
    name: z.string(),
    age: z.number().optional(),
    occupation: z.string().optional(),
    goals: z.array(z.string()).optional(),
    painPoints: z.array(z.string()).optional(),
  })).optional(),
})

export const personaGenerationDefinition: ModuleDefinition = {
  type: 'persona-generation',
  name: 'Persona Generation',
  description: 'Generate detailed customer personas based on your business information',
  schema: personaGenerationSchema,
  icon: '👤',
  category: 'Customer',
}

