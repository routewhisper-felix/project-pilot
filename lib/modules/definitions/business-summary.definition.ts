/**
 * Business Summary module definition
 */

import { z } from 'zod'
import type { ModuleDefinition } from '../types'
import { baseModuleDataSchema } from './base'

const businessSummarySchema = baseModuleDataSchema.extend({
  summary: z.string().optional(),
  keyPoints: z.array(z.string()).optional(),
  nextSteps: z.array(z.string()).optional(),
  documentUrl: z.string().url().optional(),
})

export const businessSummaryDefinition: ModuleDefinition = {
  type: 'business-summary',
  name: 'Business Summary',
  description: 'Generate a comprehensive summary of your business information',
  schema: businessSummarySchema,
  icon: '📄',
  category: 'Overview',
}

