import { generateObject } from 'ai'
import { z } from 'zod'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { WizardStep } from '@/lib/wizard/types'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import { createLoggedOpenAIProvider } from '@/lib/business/export/markdown-generator'

const suggestionsSchema = z.object({
  suggestions: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe('Array of 2-4 preset suggestions for the field'),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { field, context }: { field: WizardStep; context?: Record<string, string> } = body

    if (!field) {
      return validationErrorResponse(
        { field: 'Field is required' },
        'Field is required'
      )
    }

    const fieldTemplate = MUST_FIELDS_TEMPLATE[field]
    if (!fieldTemplate) {
      return validationErrorResponse(
        { field: 'Invalid field' },
        'Invalid field'
      )
    }

    // Build rich context from provided data
    const contextEntries = context
      ? Object.entries(context).filter(
          ([_, value]) => value && typeof value === 'string' && value.trim().length > 0
        )
      : []

    // Create structured context information
    const contextInfo = contextEntries
      .map(([key, value]) => {
        const fieldLabel = MUST_FIELDS_TEMPLATE[key as WizardStep]?.label || key
        return `${fieldLabel}: ${value.trim()}`
      })
      .join('\n')

    // Determine industry/theme from context if available
    const businessName = context?.businessOrOfferingName
    const targetMarket = context?.targetMarket
    const customerNeed = context?.coreCustomerNeedOrDesire
    const industryHint = businessName
      ? `\nThe business appears to be related to: ${businessName.split(/[-:]/)[0].trim()}`
      : ''

    const systemPrompt = `You are an expert at generating contextual, realistic business suggestions.

The user is filling out a form field: "${fieldTemplate.label}"
Description: ${fieldTemplate.description}

Your task is to generate 2-4 suggestions that are:
1. Contextually relevant to any previously filled fields
2. Industry-appropriate if context suggests a specific industry
3. Diverse and actionable
4. Concise (2-8 words for short fields, 5-15 words for longer fields)
5. Complementary to existing information when context is provided

Guidelines:
- If context is provided, make suggestions that align with and complement the existing information
- If no context, provide diverse suggestions across different industries
- Make suggestions specific and actionable, not generic
- Consider relationships between fields (e.g., target market should relate to business offering)

Examples:
- Business Name: "FitTrack - A mobile app that helps beginners track their daily workouts"
- Target Market: "Young professionals aged 25-35 who want to improve their fitness but lack time"
- Customer Need: "People struggle to maintain consistent workout routines because they lack motivation"
- Value Proposition: "Personalized workout plans with AI-powered progress tracking"
- Business Goals: "Reach 10,000 active users within 6 months and achieve a 4.5+ app store rating"`

    const userPrompt = `Generate preset suggestions for: "${fieldTemplate.label}"

${contextInfo ? `Context from previously filled fields:\n${contextInfo}${industryHint}\n\n` : 'No context provided - generate diverse suggestions across different industries.\n\n'}Generate 2-4 realistic, contextual suggestions that:
${contextInfo ? '- Align with and complement the existing information provided' : '- Cover different industries and use cases'}
- Are specific and actionable
- Directly relate to this field

Make sure suggestions are diverse but contextually appropriate.`

    try {
      // Use logged provider with rate limit handling
      const model = createLoggedOpenAIProvider('gpt-5-mini', `wizard-suggestions-${field}`)
      
      const result = await generateObject({
        model,
        schema: suggestionsSchema,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        // Note: GPT-5-mini is a reasoning model and doesn't support temperature
        // Use providerOptions.reasoningEffort instead if needed
      })

      return successResponse({ suggestions: result.object.suggestions })
    } catch (error) {
      // Return fallback suggestions (graceful degradation)
      const fallbacks = getFallbackSuggestions(field)
      return successResponse({ suggestions: fallbacks })
    }
  } catch (error) {
    return handleApiError(error, 'Failed to generate suggestions')
  }
}

function getFallbackSuggestions(field: WizardStep): string[] {
  const fallbacks: Record<WizardStep, string[]> = {
    businessOrOfferingName: [
      'A fitness app for beginners',
      'A meal planning service',
      'An AI-powered writing assistant',
      'A social networking platform',
    ],
    targetMarket: [
      'Young professionals aged 25-35',
      'Small business owners',
      'Parents with young children',
      'College students',
    ],
    coreCustomerNeedOrDesire: [
      'Help people track their fitness goals',
      'Save time on meal planning',
      'Improve writing productivity',
      'Connect like-minded people',
    ],
    valueProposition: [
      'Affordable fitness tracking with personalized plans',
      'Healthy meal plans delivered to your door',
      'AI-powered writing assistance that saves time',
      'A safe space for meaningful connections',
    ],
    shortTermBusinessGoals: [
      'Reach 10,000 users in 6 months',
      'Generate $50k revenue in first year',
      'Launch MVP within 3 months',
      'Build a community of 1,000 active users',
    ],
  }

  return fallbacks[field] || []
}

