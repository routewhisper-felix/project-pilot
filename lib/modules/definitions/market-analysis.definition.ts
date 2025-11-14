/**
 * Market Analysis module definition
 */

import { z } from 'zod'
import type { ModuleDefinition } from '../types'
import { baseModuleDataSchema } from './base'

const marketAnalysisSchema = baseModuleDataSchema.extend({
  targetMarket: z.string().optional(),
  competitors: z.array(z.string()).optional(),
  marketSize: z.string().optional(),
  trends: z.array(z.string()).optional(),
})

export const marketAnalysisDefinition: ModuleDefinition = {
  type: 'market-analysis',
  name: 'Market Analysis',
  description: 'Analyze your target market and competitive landscape',
  schema: marketAnalysisSchema,
  icon: '📊',
  category: 'Market',
}

