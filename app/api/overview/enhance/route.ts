import { openai } from '@ai-sdk/openai'
import { generateObject } from 'ai'
import { z } from 'zod'
import { StorageFactory } from '@/lib/storage/storage.factory'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import type { MustFields } from '@/lib/wizard/templates'
import type { Business } from '@/lib/storage/types'
import type {
  BusinessNameEnhanced,
  TargetMarketEnhanced,
  CustomerNeedEnhanced,
  ValuePropositionEnhanced,
  BusinessGoalsEnhanced,
  LayoutSpec,
} from '@/lib/overview/types'
import {
  getFieldsNeedingRegeneration,
  updateCachedFieldDataMultiple,
  getAllCachedFieldData,
  getCachedFieldData,
} from '@/lib/overview/cache'
import {
  needsLayoutRegeneration,
  getCachedLayout,
  createCachedLayout,
} from '@/lib/overview/layout-cache'
import { getLayoutHash } from '@/lib/overview/diff'
import { estimateContentComplexity, suggestColumnSpan, suggestMinHeight } from '@/lib/overview/visualization-selector'

// Zod schemas for enhanced data
const businessNameEnhancedSchema = z.object({
  title: z.string().describe('Main business name/title'),
  subtitle: z.string().optional().describe('One-line description or tagline'),
  category: z.string().optional().describe('Business category or industry'),
  visualizationType: z.literal('title-subtitle'),
  suggestedLayout: z.object({
    colSpan: z.number().min(1).max(12),
    order: z.number(),
    minHeight: z.string().optional(),
  }),
})

const targetMarketEnhancedSchema = z.object({
  demographics: z
    .array(z.object({ label: z.string(), percentage: z.number().min(0).max(100) }))
    .optional()
    .describe('Demographic breakdown if available'),
  size: z.string().optional().describe('Market size estimate'),
  characteristics: z.array(z.string()).describe('Key characteristics of the target market'),
  segments: z.array(z.string()).describe('Market segments or customer types'),
  visualizationType: z.enum(['demographics', 'segments', 'metrics', 'list']),
  suggestedLayout: z.object({
    colSpan: z.number().min(1).max(12),
    order: z.number(),
    minHeight: z.string().optional(),
  }),
})

const customerNeedEnhancedSchema = z.object({
  problem: z.string().describe('Core problem statement'),
  painPoints: z.array(z.string()).describe('Specific pain points'),
  opportunity: z.string().optional().describe('Opportunity or solution direction'),
  visualizationType: z.enum(['flow', 'list', 'problem-solution', 'text']),
  suggestedLayout: z.object({
    colSpan: z.number().min(1).max(12),
    order: z.number(),
    minHeight: z.string().optional(),
  }),
})

const valuePropositionEnhancedSchema = z.object({
  differentiators: z.array(z.string()).describe('Key differentiators'),
  advantages: z.array(z.string()).describe('Competitive advantages'),
  metrics: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .optional()
    .describe('Quantifiable metrics if available'),
  visualizationType: z.enum(['comparison', 'features', 'metrics', 'list']),
  suggestedLayout: z.object({
    colSpan: z.number().min(1).max(12),
    order: z.number(),
    minHeight: z.string().optional(),
  }),
})

const businessGoalsEnhancedSchema = z.object({
  goals: z.array(
    z.object({
      description: z.string(),
      targetValue: z.string().optional().describe('The target value/metric extracted from the goal description (e.g., "15%", "75%", "2 sessions")'),
      progress: z.number().min(0).max(100).nullable().optional(),
      metrics: z.array(z.string()).optional(),
      timeline: z.string().optional(),
    })
  ),
  visualizationType: z.enum(['progress', 'timeline', 'dashboard', 'list']),
  suggestedLayout: z.object({
    colSpan: z.number().min(1).max(12),
    order: z.number(),
    minHeight: z.string().optional(),
  }),
})

const layoutSpecSchema = z.object({
  grid: z.object({
    columns: z.number().min(1).max(24).default(12),
    rows: z.union([z.literal('auto'), z.number()]).default('auto'),
    gap: z.string().default('1.5rem'),
  }),
  items: z.array(
    z.object({
      field: z.string(),
      colSpan: z.number().min(1).max(12),
      rowSpan: z.number().optional(),
      order: z.number(),
      minHeight: z.string().optional(),
      responsive: z
        .object({
          sm: z.object({ colSpan: z.number(), order: z.number() }).optional(),
          md: z.object({ colSpan: z.number(), order: z.number() }).optional(),
          lg: z.object({ colSpan: z.number(), order: z.number() }).optional(),
          xl: z.object({ colSpan: z.number(), order: z.number() }).optional(),
        })
        .optional(),
      visualizationType: z.string(),
    })
  ),
  sections: z
    .array(
      z.object({
        title: z.string().optional(),
        items: z.array(z.string()),
        layout: z.enum(['grid', 'flow', 'stack']),
      })
    )
    .optional(),
})

/**
 * Enhance a single field using LLM
 */
async function enhanceField(
  fieldName: keyof MustFields,
  fieldValue: string,
  allWizardData: Partial<MustFields>
): Promise<unknown> {
  const systemPrompt = `You are an expert at analyzing business information and extracting structured insights for visualization.

Your task is to analyze the ${fieldName} field and extract structured data that can be used to create an engaging, informative visualization.

Guidelines:
- Extract key insights, metrics, and structured data
- Identify the best visualization type for this content
- Suggest optimal layout (column span, order, height)
- Be concise but comprehensive
- Focus on actionable insights`

  let schema: z.ZodSchema
  let userPrompt: string

  switch (fieldName) {
    case 'businessOrOfferingName':
      schema = businessNameEnhancedSchema
      userPrompt = `Analyze this business name and extract:
- Title: The main business name
- Subtitle: A compelling one-line description or tagline (if extractable)
- Category: Business category or industry (if identifiable)

Business name: "${fieldValue}"

Extract the title and subtitle. The subtitle should be a concise, compelling description that complements the title.`
      break

    case 'targetMarket':
      schema = targetMarketEnhancedSchema
      userPrompt = `Analyze this target market description and extract:
- Demographics: Age groups, professions, or other demographic data (if mentioned)
- Market size: Size estimate (if mentioned)
- Characteristics: Key characteristics of the target market
- Segments: Different market segments or customer types

Target market: "${fieldValue}"

Extract structured data that can be visualized. If demographics are mentioned with percentages, extract them. Identify market segments.`
      break

    case 'coreCustomerNeedOrDesire':
      schema = customerNeedEnhancedSchema
      userPrompt = `Analyze this customer need description and extract:
- Problem: The core problem statement
- Pain Points: Specific pain points mentioned
- Opportunity: The opportunity or solution direction (if mentioned)

Customer need: "${fieldValue}"

Extract the problem clearly and list all pain points.`
      break

    case 'valueProposition':
      schema = valuePropositionEnhancedSchema
      userPrompt = `Analyze this value proposition and extract:
- Differentiators: Key differentiators or unique features
- Advantages: Competitive advantages
- Metrics: Quantifiable metrics or benefits (if mentioned)

Value proposition: "${fieldValue}"

Extract differentiators and advantages. If metrics are mentioned, extract them.`
      break

    case 'shortTermBusinessGoals':
      schema = businessGoalsEnhancedSchema
      userPrompt = `Analyze these business goals and extract:
- Goals: Each goal as a structured object with description, targetValue (the key metric/target number from the description), progress (only if explicitly mentioned as a percentage 0-100), metrics, and timeline

Business goals: "${fieldValue}"

Break down each goal. For each goal, extract the targetValue - this is the key metric or target number mentioned in the description. Examples:
- "Achieve a 15% monthly increase" → targetValue: "15%"
- "Maintain a user retention rate of at least 75%" → targetValue: "75%"
- "Increase monthly revenue by 20%" → targetValue: "20%"
- "users to attend at least 2 sessions per week" → targetValue: "2"

IMPORTANT: 
- Always extract the targetValue from each goal description - this is the key metric that should be displayed
- Only include progress if it's explicitly mentioned in the text (e.g., "50% complete", "halfway done"). If progress is not mentioned, omit the progress field entirely (do not set it to null)
- Extract metrics and timelines if mentioned`
      break

    default:
      throw new Error(`Unknown field: ${fieldName}`)
  }

  try {
    const result = await generateObject({
      model: openai('gpt-4o-mini'),
      schema,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
    })

    return result.object
  } catch (error) {
    console.error(`Error enhancing field ${fieldName}:`, error)
    throw error
  }
}

/**
 * Generate layout specification using LLM
 */
async function generateLayout(
  wizardData: Partial<MustFields>,
  enhancedData: Record<string, unknown>
): Promise<LayoutSpec> {
  const systemPrompt = `You are an expert UI/UX designer specializing in dashboard layouts.

Your task is to generate an optimal CSS Grid layout specification for a business overview dashboard based on the wizard data and enhanced field data.

Guidelines:
- Use a 12-column grid system
- Determine optimal column spans for each field based on content importance and visualization type
- Set display order based on visual hierarchy (most important first)
- Consider content length and complexity
- Ensure responsive design (mobile: stack, tablet: 2-column, desktop: full grid)
- Business name should always be full-width (colSpan: 12, order: 1)
- Balance visual weight across the layout
- Use appropriate gaps (1.5rem default)

Return a complete layout specification.`

  const fieldsInfo = Object.entries(wizardData)
    .map(([field, value]) => {
      const enhanced = enhancedData[field]
      const visualizationType = (enhanced as { visualizationType?: string })?.visualizationType || 'text'
      const suggestedLayout = (enhanced as { suggestedLayout?: { colSpan?: number; order?: number } })?.suggestedLayout

      return {
        field,
        content: typeof value === 'string' ? value.substring(0, 200) : String(value),
        visualizationType,
        suggestedColSpan: suggestedLayout?.colSpan,
        suggestedOrder: suggestedLayout?.order,
      }
    })
    .filter((info) => info.content)

  const userPrompt = `Generate an optimal layout for these fields:

${JSON.stringify(fieldsInfo, null, 2)}

Create a layout that:
1. Makes the business name prominent (full width, first)
2. Distributes other fields based on their importance and content
3. Ensures good visual balance
4. Is responsive (mobile: all items colSpan 12, tablet: 2-column, desktop: optimized spans)
5. Uses appropriate ordering for visual hierarchy

Return the complete layout specification.`

  try {
    const result = await generateObject({
      model: openai('gpt-4o-mini'),
      schema: layoutSpecSchema,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.5, // Slightly higher for creative layout decisions
    })

    return result.object as LayoutSpec
  } catch (error) {
    console.error('Error generating layout:', error)
    // Fallback to default layout - only include fields that exist
    const defaultItems: LayoutSpec['items'] = []
    let order = 1
    if (wizardData.businessOrOfferingName) {
      defaultItems.push({ field: 'businessOrOfferingName', colSpan: 12, order: order++, visualizationType: 'title-subtitle' })
    }
    if (wizardData.targetMarket) {
      defaultItems.push({ field: 'targetMarket', colSpan: 6, order: order++, visualizationType: 'segments' })
    }
    if (wizardData.coreCustomerNeedOrDesire) {
      defaultItems.push({ field: 'coreCustomerNeedOrDesire', colSpan: 6, order: order++, visualizationType: 'problem-solution' })
    }
    if (wizardData.valueProposition) {
      defaultItems.push({ field: 'valueProposition', colSpan: 6, order: order++, visualizationType: 'features' })
    }
    if (wizardData.shortTermBusinessGoals) {
      defaultItems.push({ field: 'shortTermBusinessGoals', colSpan: 6, order: order++, visualizationType: 'progress' })
    }
    return {
      grid: { columns: 12, rows: 'auto', gap: '1.5rem' },
      items: defaultItems,
    }
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { businessId, wizardData }: { businessId: string; wizardData: Partial<MustFields> } = body

    if (!businessId) {
      return validationErrorResponse({ businessId: 'Business ID is required' }, 'Business ID is required')
    }

    if (!wizardData || typeof wizardData !== 'object' || Object.keys(wizardData).length === 0) {
      console.error('Enhancement API: Invalid wizard data', { businessId, wizardData, body })
      return validationErrorResponse(
        { wizardData: 'Wizard data is required and must not be empty' },
        'Wizard data is required and must not be empty'
      )
    }

    // Filter out empty values and ensure all values are strings
    const validWizardData: Partial<MustFields> = {}
    for (const [key, value] of Object.entries(wizardData)) {
      if (value && typeof value === 'string' && value.trim().length > 0) {
        validWizardData[key as keyof MustFields] = value.trim()
      }
    }

    if (Object.keys(validWizardData).length === 0) {
      console.error('Enhancement API: No valid wizard data fields', { businessId, wizardData })
      return validationErrorResponse(
        { wizardData: 'Wizard data must contain at least one non-empty field' },
        'Wizard data must contain at least one non-empty field'
      )
    }

    // On server-side, use Prisma adapter if available, otherwise fall back to localStorage
    let storageService = StorageFactory.create()
    
    // Try to create storage service with Prisma adapter on server-side
    if (typeof window === 'undefined') {
      try {
        const { PrismaAdapter } = await import('@/lib/storage/adapters/prisma.adapter')
        const { LocalStorageAdapter } = await import('@/lib/storage/adapters/local-storage.adapter')
        const prismaAdapter = new PrismaAdapter()
        const localStorageAdapter = new LocalStorageAdapter()
        
        // Check if Prisma is available
        if (await prismaAdapter.isAvailable()) {
          storageService = StorageFactory.createWithAdapters(localStorageAdapter, prismaAdapter, 'dual')
        }
      } catch (error) {
        // Prisma not available, use localStorage only
        console.warn('Prisma adapter not available, using localStorage only:', error)
      }
    }
    
    let business = await storageService.getBusiness(businessId)
    let businessFromClient = false

    if (!business) {
      // If business not found in storage, check if it was passed in the request body
      // This can happen if the business is only in client-side localStorage
      const { business: businessData } = body as { business?: Business }
      
      if (businessData && businessData.id === businessId) {
        business = businessData
        businessFromClient = true
        console.log('Using business data from client request (not in server storage)')
      } else {
        console.error('Business not found in storage', {
          businessId,
          storageMode: storageService.getMode?.(),
          hasPrisma: typeof window === 'undefined',
        })
        return validationErrorResponse({ businessId: 'Business not found' }, 'Business not found')
      }
    }

    // Get existing cached data
    const cachedEnhancedData = (business.overviewEnhancedData as import('@/lib/overview/types').CachedEnhancedData) || null
    const cachedLayout = business.overviewLayout as import('@/lib/overview/types').CachedLayout | null

    // Check which fields need regeneration (use filtered valid data)
    const fieldsNeedingRegeneration = getFieldsNeedingRegeneration(validWizardData, cachedEnhancedData)

    // Enhance fields that need regeneration
    const enhancedFields: Array<{
      fieldName: keyof MustFields
      wizardData: Partial<MustFields>
      enhancedData: unknown
    }> = []

    for (const fieldName of fieldsNeedingRegeneration) {
      const fieldValue = validWizardData[fieldName]
      if (fieldValue && typeof fieldValue === 'string') {
        try {
          const enhanced = await enhanceField(fieldName, fieldValue, validWizardData)
          enhancedFields.push({
            fieldName,
            wizardData: validWizardData,
            enhancedData: enhanced,
          })
        } catch (error) {
          console.error(`Failed to enhance field ${fieldName}:`, error)
          // Continue with other fields
        }
      }
    }

    // Update cached enhanced data
    let updatedEnhancedData = getAllCachedFieldData(cachedEnhancedData)
    if (enhancedFields.length > 0) {
      updatedEnhancedData = updateCachedFieldDataMultiple(
        enhancedFields.map(({ fieldName, wizardData, enhancedData }) => ({
          fieldName,
          wizardData,
          enhancedData: enhancedData as import('@/lib/overview/types').EnhancedFieldData,
        })),
        updatedEnhancedData
      )
    }

    // Check if layout needs regeneration
    const needsLayout = needsLayoutRegeneration(validWizardData, cachedLayout)
    let layout: LayoutSpec | null = null

    if (needsLayout) {
      // Generate new layout
      const allEnhancedData: Record<string, unknown> = {}
      const fieldNames: Array<keyof MustFields> = [
        'businessOrOfferingName',
        'targetMarket',
        'coreCustomerNeedOrDesire',
        'valueProposition',
        'shortTermBusinessGoals',
      ]
      for (const fieldName of fieldNames) {
        if (validWizardData[fieldName]) {
          const cached = getCachedFieldData(fieldName, updatedEnhancedData)
          if (cached) {
            allEnhancedData[fieldName] = cached
          }
        }
      }

      layout = await generateLayout(validWizardData, allEnhancedData)
    } else {
      // Use cached layout
      layout = getCachedLayout(cachedLayout)
    }

    // Save updated data to business (only if business exists in server storage)
    if (!businessFromClient && (enhancedFields.length > 0 || needsLayout)) {
      try {
        await storageService.updateBusiness(businessId, {
          overviewEnhancedData: updatedEnhancedData,
          overviewLayout: layout ? createCachedLayout(validWizardData, layout) : business.overviewLayout,
        })
      } catch (error) {
        console.error('Failed to save enhanced data to storage:', error)
        // Continue anyway - we'll return the data so client can save it
      }
    } else if (businessFromClient) {
      // Business is only in client storage - don't try to save on server
      // Client will handle saving to its own localStorage
      console.log('Skipping server-side save for client-only business')
    }

    return successResponse({
      enhancedData: updatedEnhancedData,
      layout: layout ? createCachedLayout(validWizardData, layout) : cachedLayout,
      fieldsRegenerated: fieldsNeedingRegeneration,
      layoutRegenerated: needsLayout,
    })
  } catch (error) {
    return handleApiError(error, 'Failed to enhance overview data')
  }
}

