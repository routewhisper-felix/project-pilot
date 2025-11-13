import { generateObject } from 'ai'
import { z } from 'zod'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { WizardStep } from '@/lib/wizard/types'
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
  researchFindings: z
    .string()
    .describe('Summary of research findings and analysis'),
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
  
  // Build comprehensive context info from ALL provided fields
  // Include all fields except the current one being researched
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
      return `You are a market research expert. Analyze the business offering and perform comprehensive market research to identify the most promising target market segments.

Context from the business:
${contextInfo || 'No additional context provided'}

Your task:
1. Analyze the business offering to understand what it does
2. Research potential market segments that would benefit from this offering
3. Consider demographics, psychographics, market size, and buying behavior
4. Identify the most promising target market segment
5. Provide detailed reasoning for why this segment is the best fit

Think step-by-step:
- What does the business offering solve?
- Who typically faces this problem?
- What are the characteristics of ideal customers?
- What is the market size and potential?
- Why is this segment the best target?

Provide a detailed reasoning chain showing your analysis, then recommend the best target market description.`

    case 'coreCustomerNeedOrDesire':
      return `You are a customer research and behavioral analysis expert. Based on the business offering and target market, research and identify the core customer problems and needs.

Context from the business:
${contextInfo || 'No additional context provided'}

Your task:
1. Analyze the business offering and target market
2. Research common problems and pain points in this market segment
3. Identify the core customer need or desire that this offering addresses
4. Consider customer behavior, motivations, and unmet needs
5. Provide detailed reasoning for why this is the core need

Think step-by-step:
- What problems does the target market face?
- What are their unmet needs or desires?
- What pain points are most significant?
- How does the business offering address these?
- What is the core need that drives customer behavior?

Provide a detailed reasoning chain showing your analysis, then recommend the core customer need or desire.`

    case 'valueProposition':
      return `You are a competitive strategy and positioning expert. Research the competitive landscape and analyze how to position this offering uniquely.

Context from the business:
${contextInfo || 'No additional context provided'}

Your task:
1. Analyze the business offering and customer need
2. Research competitive alternatives and how they address the need
3. Identify what makes this offering unique and valuable
4. Develop a compelling value proposition that differentiates from competitors
5. Provide detailed reasoning for the positioning

Think step-by-step:
- What alternatives do customers currently use?
- What are the limitations of existing solutions?
- What unique value does this offering provide?
- How is it different or better?
- Why would customers choose this over alternatives?

Provide a detailed reasoning chain showing your analysis, then recommend a compelling value proposition.`

    case 'shortTermBusinessGoals':
      return `You are a business strategy and goal-setting expert. Research industry benchmarks and suggest realistic, measurable short-term goals.

Context from the business:
${contextInfo || 'No additional context provided'}

Your task:
1. Analyze the business offering, target market, and value proposition
2. Research industry benchmarks and typical growth patterns
3. Identify realistic short-term goals (3-12 months)
4. Ensure goals are specific, measurable, achievable, relevant, and time-bound (SMART)
5. Provide detailed reasoning for why these goals are appropriate

Think step-by-step:
- What are typical milestones for this type of business?
- What are industry benchmarks for growth?
- What is realistic given the business stage?
- What metrics matter most (users, revenue, retention, etc.)?
- What timeframe is appropriate for "short-term"?

Provide a detailed reasoning chain showing your analysis, then recommend realistic short-term business goals.`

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
    }: {
      field: WizardStep
      context?: Record<string, string>
      userQuestion?: string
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

    const systemPrompt = `You are an expert business consultant with deep knowledge in market research, customer analysis, competitive strategy, and goal setting.

Your task is to perform intelligent research and analysis to help a business founder fill out a specific field in their business information wizard.

CRITICAL: You MUST use ALL of the provided business context in your analysis. Every piece of information from previous fields is important and should be considered in your research and reasoning.

Guidelines:
- Use chain-of-thought reasoning - break down your analysis into clear, logical steps
- Show your thinking process transparently
- Base your research on ALL provided business context - use every field that has been filled
- Consider how all previous fields relate to each other and to the current field
- Consider industry best practices and benchmarks
- Provide actionable, specific recommendations
- Be realistic and practical in your suggestions
- Explain your reasoning clearly at each step
- Reference specific context fields in your reasoning when relevant

Structure your response with:
1. A reasoning chain (3-8 steps) showing your analytical process that references the provided context
2. Research findings summarizing your analysis based on the context
3. A final recommendation that is specific and actionable, derived from the context
4. A confidence level (0-1) indicating how certain you are in the recommendation`

    const fieldSpecificPrompt = getFieldSpecificPrompt(field, contextInfo)
    const userPrompt = `${fieldSpecificPrompt}

${userQuestion ? `\nAdditional user question: ${userQuestion}\n` : ''}

Provide a comprehensive analysis with reasoning chain, research findings, and a final recommendation for: "${fieldTemplate.label}"

Make sure to:
- Show your reasoning process step-by-step
- Base recommendations on the provided context
- Be specific and actionable
- Provide a confidence level for your recommendation`

    try {
      // Use logged provider with rate limit handling
      const model = createLoggedOpenAIProvider('gpt-5-mini', `wizard-research-${field}`)
      
      const result = await generateObject({
        model,
        schema: researchResponseSchema,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        // Note: GPT-5-mini is a reasoning model and doesn't support temperature
        // Use providerOptions.reasoningEffort instead if needed
        maxTokens: 2000, // Allow for longer reasoning chains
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
          researchFindings: 'Research could not be completed due to API quota limits. Please check your OpenAI account billing and try again later.',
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
          researchFindings: 'Research could not be completed due to rate limiting. Please try again after the specified wait time.',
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
        researchFindings: 'Research could not be completed due to an error.',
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

