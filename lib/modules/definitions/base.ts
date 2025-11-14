/**
 * Base module definition schema
 * 
 * Provides shared base schema for all module definitions.
 * All modules extend this base schema to include common fields like timestamps.
 */

import { z } from 'zod'

/**
 * Base module data schema
 * 
 * Contains common fields that all module data types should have:
 * - createdAt: ISO timestamp when the module was created
 * - updatedAt: ISO timestamp when the module was last updated
 */
export const baseModuleDataSchema = z.object({
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

