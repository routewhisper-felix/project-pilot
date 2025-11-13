import { generateObject } from 'ai'
import { z } from 'zod'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { MustFields } from '@/lib/wizard/templates'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import { createLoggedOpenAIProvider } from '@/lib/business/export/markdown-generator'

const extractedDataSchema = z.object({
  businessOrOfferingName: z
    .string()
    .nullable()
    .describe('The business or offering name extracted from the document'),
  targetMarket: z
    .string()
    .nullable()
    .describe('The target market or customer segment'),
  coreCustomerNeedOrDesire: z
    .string()
    .nullable()
    .describe('The core customer need or desire being addressed'),
  valueProposition: z
    .string()
    .nullable()
    .describe('The value proposition or unique selling point'),
  shortTermBusinessGoals: z
    .string()
    .nullable()
    .describe('Short-term business goals or objectives'),
})

const extractionResponseSchema = z.object({
  extractedData: extractedDataSchema,
  confidence: z
    .object({
      businessOrOfferingName: z.number().min(0).max(1),
      targetMarket: z.number().min(0).max(1),
      coreCustomerNeedOrDesire: z.number().min(0).max(1),
      valueProposition: z.number().min(0).max(1),
      shortTermBusinessGoals: z.number().min(0).max(1),
    })
    .describe('Confidence scores for each extracted field (0-1)'),
  summary: z
    .string()
    .describe('Brief summary of what was extracted from the document'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { document }: { document: string } = body

    if (!document || typeof document !== 'string' || document.trim().length === 0) {
      return validationErrorResponse(
        { document: 'Document text is required' },
        'Document text is required'
      )
    }

    if (document.trim().length < 50) {
      return validationErrorResponse(
        { document: 'Document must be at least 50 characters long' },
        'Document must be at least 50 characters long'
      )
    }

    const systemPrompt = `You are an expert at extracting business information from documents.

Your task is to analyze business documentation (business plans, pitch decks, notes, etc.) and extract structured information that matches these fields:

1. Business or Offering Name: The unique identifier for the business and a one-line description
2. Target Market: Who the offering is aimed at
3. Core Customer Need or Desire: The specific problem the offering solves
4. Value Proposition: The specific promise of value and how the offering is distinct
5. Short-Term Business Goals: Articulated objectives for the business

Guidelines:
- Extract information accurately from the document
- If a field is not mentioned or unclear, set it to null
- Provide confidence scores (0-1) for each field based on how clearly it's stated in the document
- Keep extracted text concise but complete
- Preserve the original meaning and intent
- For business goals, focus on short-term, specific, measurable objectives

Return null for fields that cannot be reasonably extracted from the document.`

    const userPrompt = `Extract business information from this document:

${document}

Extract all relevant information that matches the required fields. Provide confidence scores based on how clearly each piece of information is stated in the document.`

    try {
      // Use logged provider with rate limit handling
      const model = createLoggedOpenAIProvider('gpt-5-mini', 'wizard-extract')
      
      const result = await generateObject({
        model,
        schema: extractionResponseSchema,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        // Note: GPT-5-mini is a reasoning model and doesn't support temperature
        // Use providerOptions.reasoningEffort instead if needed
      })

      // Convert null values to empty strings for consistency with wizard state
      const extractedData: Partial<MustFields> = {}
      const confidence: Record<string, number> = {}

      for (const [key, value] of Object.entries(result.object.extractedData)) {
        if (value !== null && value.trim().length > 0) {
          extractedData[key as keyof MustFields] = value.trim()
        }
      }

      for (const [key, value] of Object.entries(result.object.confidence)) {
        confidence[key] = value
      }

      return successResponse({
        extractedData,
        confidence,
        summary: result.object.summary,
      })
    } catch (error) {
      // Return empty extraction on error (graceful degradation)
      return successResponse({
        extractedData: {},
        confidence: {
          businessOrOfferingName: 0,
          targetMarket: 0,
          coreCustomerNeedOrDesire: 0,
          valueProposition: 0,
          shortTermBusinessGoals: 0,
        },
        summary: 'Unable to extract information from document',
        error: 'Failed to extract data, please try again or fill manually',
      })
    }
  } catch (error) {
    return handleApiError(error, 'Failed to extract business information')
  }
}

