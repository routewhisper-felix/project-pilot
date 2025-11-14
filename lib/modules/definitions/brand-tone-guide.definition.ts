/**
 * Brand Tone Guide module definition
 */

import { z } from 'zod'
import type { ModuleDefinition } from '../types'
import { baseModuleDataSchema } from './base'

const brandToneGuideSchema = baseModuleDataSchema.extend({
  qualityLevel: z.enum(['simple', 'standard', 'detailed', 'expert']).optional(),
  metadata: z.object({
    brand: z.string().optional(),
    version: z.string().optional(),
    date: z.string().optional(),
    owners: z.array(z.string()).optional(),
    audiences: z.array(z.string()).optional(),
  }).optional(),
  coreVoice: z.object({
    oneSentence: z.string().optional(),
    pillars: z.array(z.string()).optional(),
    proofAnchors: z.array(z.string()).optional(),
  }).optional(),
  toneMix: z.object({
    default: z.record(z.string(), z.number()).optional(),
    channels: z.array(z.object({
      channel: z.string(),
      toneMix: z.record(z.string(), z.number()),
      notes: z.string().optional(),
    })).optional(),
  }).optional(),
  audienceTuning: z.array(z.object({
    persona: z.string(),
    needs: z.string().optional(),
    toneShift: z.string().optional(),
    examplePhrases: z.array(z.string()).optional(),
  })).optional(),
  voiceTraits: z.array(z.object({
    trait: z.string(),
    do: z.string(),
    dont: z.string(),
  })).optional(),
  lexicon: z.object({
    prefer: z.array(z.string()).optional(),
    avoid: z.array(z.string()).optional(),
    signaturePhrases: z.array(z.string()).optional(),
    valueFrames: z.array(z.string()).optional(),
  }).optional(),
  styleMechanics: z.object({
    person: z.string().optional(),
    tense: z.string().optional(),
    sentenceLength: z.string().optional(),
    headlines: z.string().optional(),
    numbers: z.string().optional(),
    jargon: z.string().optional(),
    formatting: z.string().optional(),
    accessibility: z.string().optional(),
    localization: z.string().optional(),
  }).optional(),
  toneShifts: z.array(z.object({
    situation: z.string(),
    useMore: z.string(),
    useLess: z.string(),
    example: z.string().optional(),
  })).optional(),
  examples: z.array(z.object({
    before: z.string(),
    after: z.string(),
  })).optional(),
  microcopy: z.object({
    buttons: z.array(z.string()).optional(),
    emptyStates: z.array(z.string()).optional(),
    helpText: z.array(z.string()).optional(),
    errorTone: z.string().optional(),
    successToast: z.string().optional(),
  }).optional(),
  governance: z.object({
    approvals: z.array(z.string()).optional(),
    updateCadence: z.string().optional(),
    qualityChecks: z.array(z.string()).optional(),
    trainingSet: z.string().optional(),
  }).optional(),
  implementationNotes: z.string().optional(),
  guide: z.string().optional(),
  // Legacy fields for backward compatibility
  brandValues: z.array(z.string()).optional(),
  tone: z.string().optional(),
  voice: z.string().optional(),
  guidelines: z.string().optional(),
})

export const brandToneGuideDefinition: ModuleDefinition = {
  type: 'brand-tone-guide',
  name: 'Brand & Tone Guide',
  description: 'Create a comprehensive brand and tone guide for your business',
  schema: brandToneGuideSchema,
  icon: '🎨',
  category: 'Brand',
}

