import { generateObject } from 'ai'
import { z } from 'zod'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { WizardStep } from '@/lib/wizard/types'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { QUALITY_LEVEL_CONFIG } from '@/lib/business/export/types'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import { createLoggedOpenAIProvider, RateLimitError } from '@/lib/business/export/markdown-generator'

const reasoningStepSchema = z.object({
  step: z.number().describe('Step number in the reasoning chain'),
  title: z.string().describe('Title or summary of this reasoning step'),
  content: z.string().describe('Detailed content of this reasoning step'),
})

const researchResponseSchema = z.object({
  reasoningChain: z
    .array(reasoningStepSchema)
    .min(3)
    .max(8)
    .describe('Step-by-step reasoning chain showing the AI thinking process'),
  recommendation: z
    .string()
    .describe('Final recommendation for the field based on research and reasoning'),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe('Confidence level in the recommendation (0-1)'),
})

// Field-specific research prompts
function getFieldSpecificPrompt(field: WizardStep, context: Record<string, string>): string {
  const fieldTemplate = MUST_FIELDS_TEMPLATE[field]
  
  // Build comprehensive context info from ALL provided wizard fields
  // Include all fields from the wizard (businessOrOfferingName, targetMarket, 
  // coreCustomerNeedOrDesire, valueProposition, shortTermBusinessGoals) except the current one being researched
  // This ensures the AI has full context from all previously filled fields
  const contextInfo = Object.entries(context)
    .filter(([key, value]) => {
      // Exclude current field and only include non-empty values
      return key !== field && value && typeof value === 'string' && value.trim().length > 0
    })
    .map(([key, value]) => {
      const fieldLabel = MUST_FIELDS_TEMPLATE[key as WizardStep]?.label || key
      return `${fieldLabel}: ${value.trim()}`
    })
    .join('\n')

  switch (field) {
    case 'targetMarket':
      return `Market research expert: Identify the most promising target market segment.

Context:
${contextInfo || 'No additional context provided'}

Analysis:
- What problem does the business solve?
- Who faces this problem? (demographics, psychographics, buying behavior)
- What is the market size and potential?
- Why is this segment the best target?

Provide reasoning chain and recommend the best target market description.`

    case 'coreCustomerNeedOrDesire':
      return `Customer research expert: Identify the core customer need or desire.

Context:
${contextInfo || 'No additional context provided'}

Analysis:
- What problems does the target market face?
- What are their unmet needs or desires?
- What pain points are most significant?
- How does the business offering address these?
- What is the core need that drives customer behavior?

Provide reasoning chain and recommend the core customer need or desire.`

    case 'valueProposition':
      return `Competitive strategy expert: Develop a compelling value proposition that differentiates from competitors.

Context:
${contextInfo || 'No additional context provided'}

Analysis:
- What alternatives do customers currently use?
- What are the limitations of existing solutions?
- What unique value does this offering provide?
- How is it different or better?
- Why would customers choose this over alternatives?

Provide reasoning chain and recommend a compelling value proposition.`

    case 'shortTermBusinessGoals':
      return `Business strategy expert: Suggest realistic, measurable short-term goals (3-12 months).

Context:
${contextInfo || 'No additional context provided'}

Analysis:
- What are typical milestones for this type of business?
- What are industry benchmarks for growth?
- What is realistic given the business stage?
- What metrics matter most (users, revenue, retention, etc.)?
- Ensure goals are SMART (specific, measurable, achievable, relevant, time-bound)

Provide reasoning chain and recommend realistic short-term business goals.`

    default:
      return `Analyze the business context and provide a well-researched recommendation for: ${fieldTemplate.label}`
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      field,
      context,
      userQuestion,
      qualityLevel = 'simple',
    }: {
      field: WizardStep
      context?: Record<string, string>
      userQuestion?: string
      qualityLevel?: ExportQualityLevel
    } = body

    if (!field) {
      return validationErrorResponse(
        { field: 'Field is required' },
        'Field is required'
      )
    }

    // Don't allow research on the first field (needs context)
    if (field === 'businessOrOfferingName') {
      return validationErrorResponse(
        { field: 'Research is not available for the first field' },
        'Research requires context from previous fields'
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
    // NOTE: context contains ALL wizard fields (businessOrOfferingName, targetMarket, 
    // coreCustomerNeedOrDesire, valueProposition, shortTermBusinessGoals) from wizardState.data
    // We filter to only include non-empty values, and getFieldSpecificPrompt will exclude the current field
    const contextData = context || {}
    const contextInfo = Object.entries(contextData)
      .filter(([_, value]) => value && typeof value === 'string' && value.trim().length > 0)
      .reduce((acc, [key, value]) => {
        acc[key] = value.trim()
        return acc
      }, {} as Record<string, string>)

    // Check if we have minimum context (at least business name)
    if (!contextInfo.businessOrOfferingName) {
      return validationErrorResponse(
        { context: 'Business name is required for research' },
        'Research requires at least the business name to be filled'
      )
    }

    const systemPrompt = `You are an expert business consultant. Perform research and analysis to help fill out a specific field in a business information wizard.

CRITICAL: Use ALL provided business context in your analysis.

Guidelines:
- Break down analysis into clear, logical steps (3-8 steps)
- Base recommendations on ALL provided business context
- Consider how previous fields relate to the current field
- Apply industry best practices and benchmarks
- Provide specific, actionable recommendations
- Reference specific context fields in your reasoning

Response structure:
1. Reasoning chain (3-8 steps) referencing the provided context
2. Final recommendation (specific and actionable)
3. Confidence level (0-1)`

    const fieldSpecificPrompt = getFieldSpecificPrompt(field, contextInfo)
    const userPrompt = `${fieldSpecificPrompt}

${userQuestion ? `\nAdditional user question: ${userQuestion}\n` : ''}

Provide reasoning chain and final recommendation for: "${fieldTemplate.label}"
- Base recommendations on the provided context
- Be specific and actionable
- Include confidence level (0-1)`

    try {
      // Get quality level configuration
      const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel] || QUALITY_LEVEL_CONFIG.simple
      
      // Use logged provider with rate limit handling
      const model = createLoggedOpenAIProvider(qualityConfig.model, `wizard-research-${field}`)
      
      const result = await generateObject({
        model,
        schema: researchResponseSchema,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        // Use minimal reasoning effort for efficiency, with cost-saving optimizations
        providerOptions: {
          openai: {
            reasoningEffort: 'minimal', // Override to minimal for faster, more efficient research
            textVerbosity: qualityConfig.textVerbosity,
            serviceTier: 'flex', // 50% cheaper processing with increased latency trade-off
            reasoningSummary: 'auto', // Get condensed reasoning summaries for transparency
          },
        },
        maxTokens: qualityConfig.intermediateMaxTokens, // Use quality-specific token limit
      })

      return successResponse({
        ...result.object,
        field,
      })
    } catch (error) {
      // Extract nested error from AI_RetryError
      let actualError = error
      let lastError = (error as any)?.lastError
      
      // AI SDK wraps errors in AI_RetryError with lastError property
      if (lastError && lastError instanceof Error) {
        actualError = lastError
      }
      
      // Extract error details
      const errorMessage = actualError instanceof Error ? actualError.message : String(actualError)
      const statusCode = (actualError as any)?.statusCode || (error as any)?.statusCode
      const errorCode = (actualError as any)?.data?.error?.code || (error as any)?.data?.error?.code
      
      // Check for quota/billing errors (402/403) vs rate limits (429)
      // Note: OpenAI sometimes returns 429 with 'insufficient_quota' error code
      // In that case, prioritize the error code over status code
      const isQuotaError = errorCode === 'insufficient_quota' ||
                          statusCode === 402 || 
                          statusCode === 403 || 
                          errorMessage.includes('quota') || 
                          errorMessage.includes('billing')
      
      // Rate limit is 429 WITHOUT 'insufficient_quota' error code
      const isRateLimit = (error instanceof RateLimitError || statusCode === 429) && !isQuotaError
      
      // Log the actual error for debugging
      console.error('AI Research Error:', {
        field,
        error: errorMessage,
        statusCode,
        errorCode,
        isRateLimit,
        isQuotaError,
        stack: actualError instanceof Error ? actualError.stack : undefined,
        retryAfter: error instanceof RateLimitError ? error.retryAfter : undefined,
        timestamp: new Date().toISOString(),
      })
      
      // Handle quota/billing errors FIRST (they take priority over rate limits)
      if (isQuotaError) {
        return successResponse({
          reasoningChain: [
            {
              step: 1,
              title: 'API quota exceeded',
              content: 'OpenAI API quota has been exceeded. Please check your account billing and plan details. You may need to add credits or upgrade your plan.',
            },
          ],
          recommendation: '',
          confidence: 0,
          field,
          error: 'API quota exceeded. Please check your billing and plan details.',
        })
      }
      
      // Handle rate limit errors (429 without quota error code)
      if (isRateLimit && error instanceof RateLimitError) {
        const retryAfterSeconds = error.retryAfter || 60
        const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60)
        
        return successResponse({
          reasoningChain: [
            {
              step: 1,
              title: 'Rate limit exceeded',
              content: `OpenAI API rate limit exceeded. Please wait ${retryAfterMinutes} minute${retryAfterMinutes !== 1 ? 's' : ''} before trying again.`,
            },
          ],
          recommendation: '',
          confidence: 0,
          field,
          error: `Rate limit: Retry after ${retryAfterSeconds} seconds`,
        })
      }
      
      // Return error response (graceful degradation)
      return successResponse({
        reasoningChain: [
          {
            step: 1,
            title: 'Error occurred',
            content: 'Unable to perform research at this time. Please try again or fill the field manually.',
          },
        ],
        recommendation: '',
        confidence: 0,
        field,
        error: errorMessage || 'Failed to perform research, please try again',
      })
    }
  } catch (error) {
    return handleApiError(error, 'Failed to perform AI research')
  }
}

