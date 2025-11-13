import { generateText } from 'ai'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { WizardStep } from '@/lib/wizard/types'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import { createLoggedOpenAIProvider } from '@/lib/business/export/markdown-generator'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      text,
      field,
      context,
      focus = 'all',
    }: {
      text: string
      field: WizardStep
      context?: Record<string, string>
      focus?: 'clarity' | 'uniqueness' | 'brevity' | 'completeness' | 'all'
    } = body

    if (!text || !field) {
      return validationErrorResponse(
        {
          ...(!text && { text: 'Text is required' }),
          ...(!field && { field: 'Field is required' }),
        },
        'Text and field are required'
      )
    }

    const fieldTemplate = MUST_FIELDS_TEMPLATE[field]
    if (!fieldTemplate) {
      return validationErrorResponse(
        { field: 'Invalid field' },
        'Invalid field'
      )
    }

    // Build context from provided data
    const contextInfo = context
      ? Object.entries(context)
          .filter(([_, value]) => value && typeof value === 'string' && value.trim().length > 0)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      : ''

    const focusInstructions: Record<string, string> = {
      clarity: 'Focus on making the text clearer and easier to understand',
      uniqueness: 'Focus on making the text more distinctive and unique',
      brevity: 'Focus on making the text more concise while keeping all key information',
      completeness: 'Focus on making the text more complete and comprehensive',
      all: 'Improve clarity, uniqueness, brevity, and completeness',
    }

    const systemPrompt = `You are an expert at improving business writing.

Your task is to improve user input text while maintaining the original meaning and intent.
Make the text clearer, more professional, and more impactful.

Guidelines:
- Preserve the original meaning and intent
- Improve clarity and readability
- Make it more professional and polished
- Keep it concise but complete
- Maintain the user's voice and style
- Focus on: ${focusInstructions[focus]}

Return ONLY the improved text, without any explanations or additional commentary.`

    const userPrompt = `Improve this text for the field: "${fieldTemplate.label}"

Original text:
${text}

${contextInfo ? `Context from other fields:\n${contextInfo}\n\n` : ''}Provide an improved version that is clearer, more professional, and more impactful.
Return ONLY the improved text.`

    try {
      // Use logged provider with rate limit handling
      const model = createLoggedOpenAIProvider('gpt-5-mini', `wizard-improve-${field}`)
      
      const result = await generateText({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        // Note: GPT-5-mini is a reasoning model and doesn't support temperature
        // Use providerOptions.reasoningEffort instead if needed
      })

      return successResponse({
          improvedText: result.text.trim(),
          originalText: text,
      })
    } catch (error) {
      // Return original text on error (graceful degradation)
      return successResponse({
          improvedText: text,
          originalText: text,
        error: 'Failed to improve text, returning original',
      })
    }
  } catch (error) {
    return handleApiError(error, 'Failed to improve text')
  }
}

