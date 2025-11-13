import { StorageFactory } from '@/lib/storage/storage.factory'
import { handleApiError, validationErrorResponse } from '@/lib/utils/api-response'
import type { MustFields } from '@/lib/wizard/templates'
import type { BusinessModule, Business } from '@/lib/storage/types'
import { 
  generateBusinessSummaryMarkdown, 
  generateBusinessSummaryMarkdownStreaming,
  generateFallbackMarkdown,
  RateLimitError,
  type ProgressEvent 
} from '@/lib/business/export/markdown-generator'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { generatePdfFromMarkdown, generatePdfFilename } from '@/lib/business/export/pdf-generator'

/**
 * Helper function to send SSE event
 */
function sendSSEEvent(controller: ReadableStreamDefaultController, event: ProgressEvent) {
  const data = JSON.stringify(event)
  controller.enqueue(new TextEncoder().encode(`event: ${event.type}\ndata: ${data}\n\n`))
}

/**
 * Helper function to send SSE heartbeat to keep connection alive
 */
function sendHeartbeat(controller: ReadableStreamDefaultController) {
  controller.enqueue(new TextEncoder().encode(`: heartbeat\n\n`))
}

export async function POST(
  req: Request,
  { params }: { params: { businessId: string } }
) {
  try {
    const { businessId } = await params

    if (!businessId) {
      return validationErrorResponse(
        { businessId: 'Business ID is required' },
        'Business ID is required'
      )
    }

    // Check if client wants SSE streaming (via Accept header or query param)
    const acceptHeader = req.headers.get('accept') || ''
    let useStreaming = acceptHeader.includes('text/event-stream')
    
    // Try to parse stream query param from URL if available
    try {
      const url = new URL(req.url)
      if (url.searchParams.get('stream') === 'true') {
        useStreaming = true
      }
    } catch {
      // URL parsing failed, use header only
    }

    // Try to get business data from request body first (for client-only businesses)
    let business: Business | null = null
    let allModules: BusinessModule[] = []
    let qualityLevel: ExportQualityLevel = 'simple'
    let requestBody: any = null
    
    try {
      requestBody = await req.json()
      business = requestBody.business || null
      allModules = requestBody.modules || []
      qualityLevel = requestBody.qualityLevel || 'simple'
    } catch {
      // Body is empty or invalid JSON, will try storage
    }

    // If not provided in body, try to fetch from storage
    if (!business) {
      const storageService = StorageFactory.create()
      business = await storageService.getBusiness(businessId)
      
      if (!allModules.length) {
        allModules = await storageService.getModules(businessId)
      }
    }

    if (!business) {
      return validationErrorResponse(
        { businessId: 'Business not found' },
        'Business not found. Please ensure the business exists and try again.'
      )
    }

    if (!business.wizardCompleted || !business.wizardData) {
      return validationErrorResponse(
        { business: 'Wizard not completed' },
        'Business wizard must be completed before exporting summary'
      )
    }

    // Get completed modules only
    const completedModules = allModules.filter((m) => m.status === 'completed')

    // Collect wizard data
    const wizardData = business.wizardData as MustFields

    // Validate wizard data has required fields
    if (
      !wizardData.businessOrOfferingName ||
      !wizardData.targetMarket ||
      !wizardData.coreCustomerNeedOrDesire ||
      !wizardData.valueProposition ||
      !wizardData.shortTermBusinessGoals
    ) {
      return validationErrorResponse(
        { wizardData: 'Wizard data is incomplete' },
        'All wizard fields must be completed before exporting summary'
      )
    }

    // Build context for LLM
    const moduleData: Record<string, unknown> = {}
    for (const module of completedModules) {
      moduleData[module.type] = module.data
    }

    // If streaming is requested, use SSE
    if (useStreaming) {
      const stream = new ReadableStream({
        async start(controller) {
          try {
            // Send initial connection event
            sendSSEEvent(controller, {
              type: 'progress',
              step: 'connection',
              status: 'started',
              message: 'Connected to export stream',
              progress: 0,
            })

            // Set up heartbeat to keep connection alive
            const heartbeatInterval = setInterval(() => {
              try {
                sendHeartbeat(controller)
              } catch (error) {
                clearInterval(heartbeatInterval)
              }
            }, 30000) // Every 30 seconds

            // Generate markdown with progress callbacks
            let markdown: string
            try {
              markdown = await generateBusinessSummaryMarkdownStreaming(
                business,
                wizardData,
                completedModules,
                moduleData,
                (event) => {
                  try {
                    sendSSEEvent(controller, event)
                  } catch (error) {
                    console.error('Error sending SSE event:', error)
                  }
                },
                qualityLevel
              )
            } catch (markdownError) {
              console.error('Markdown generation error:', markdownError)
              
              // Handle RateLimitError specifically
              if (markdownError instanceof RateLimitError) {
                const retryAfterSeconds = markdownError.retryAfter || 60
                const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60)
                
                console.error('⚠️ Rate limit error in route handler:', {
                  retryAfter: markdownError.retryAfter,
                  retryAfterSeconds,
                  retryAfterMinutes,
                  requestId: markdownError.requestId,
                  attemptNumber: markdownError.attemptNumber,
                  statusCode: markdownError.statusCode,
                  timestamp: new Date().toISOString(),
                })
                
                // Send SSE event with retry information
                sendSSEEvent(controller, {
                  type: 'error',
                  step: 'generation',
                  status: 'failed',
                  message: `Rate limit exceeded. Please wait ${retryAfterMinutes} minute${retryAfterMinutes !== 1 ? 's' : ''} before retrying. Using fallback template...`,
                  error: `Rate limit: Retry after ${retryAfterSeconds} seconds. Request ID: ${markdownError.requestId || 'unknown'}`,
                  progress: 85,
                })
              } else {
                // Distinguish between rate limit (429) and quota/billing (402/403) errors
                // Note: OpenAI returns statusCode 429 with errorCode 'insufficient_quota' for rate limits
                // So we prioritize statusCode over errorCode
                const lastError = (markdownError as any).lastError
                const statusCode = (markdownError as any)?.statusCode || (lastError as any)?.statusCode
                const errorType = (markdownError as any)?.data?.error?.type || (lastError as any)?.data?.error?.type
                const errorCode = (markdownError as any)?.data?.error?.code || (lastError as any)?.data?.error?.code
                const errorMessage = markdownError instanceof Error ? markdownError.message : 'Unknown error'
                const requestId = (markdownError as any)?.responseHeaders?.['x-request-id'] || (lastError as any)?.responseHeaders?.['x-request-id']
                const retryAfterHeader = (markdownError as any)?.responseHeaders?.['retry-after'] || (lastError as any)?.responseHeaders?.['retry-after']
                const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null
                
                // Status code 429 is ALWAYS a rate limit, regardless of error code
                const isRateLimit = statusCode === 429
                // Quota/billing errors are 402/403, NOT 429 (even if errorCode says 'insufficient_quota')
                const isQuotaError = (statusCode === 402 || statusCode === 403) && !isRateLimit
                
                // Log detailed error information
                console.error('OpenAI API Error in route handler:', {
                  statusCode,
                  errorType,
                  errorCode,
                  errorMessage,
                  isRateLimit,
                  isQuotaError,
                  retryAfter,
                  requestId,
                  url: (markdownError as any)?.url || (lastError as any)?.url,
                  timestamp: new Date().toISOString(),
                })
                
                // Send error notification to user (only if not already sent by streaming function)
                // The streaming function should have already sent an error event, but we send a clearer one here
                let userMessage = 'AI generation failed. Using fallback template.'
                if (isRateLimit) {
                  const retryAfterSeconds = retryAfter || 60
                  const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60)
                  userMessage = `Rate limit exceeded. Please wait ${retryAfterMinutes} minute${retryAfterMinutes !== 1 ? 's' : ''} before retrying. Using fallback template...`
                } else if (isQuotaError) {
                  userMessage = 'OpenAI API quota/billing issue. Please check your account. Using fallback template.'
                }
                
                sendSSEEvent(controller, {
                  type: 'error',
                  step: 'generation',
                  status: 'failed',
                  message: userMessage,
                  error: errorMessage,
                  progress: 85,
                })
              }
              
              // Use fallback if LLM fails
              const dateStr = business.wizardCompletedAt
                ? new Date(business.wizardCompletedAt).toISOString().split('T')[0]
                : new Date().toISOString().split('T')[0]
              
              sendSSEEvent(controller, {
                type: 'progress',
                step: 'fallback',
                status: 'started',
                message: 'Using fallback template generation',
                progress: 90,
              })
              
              markdown = generateFallbackMarkdown(business, wizardData, completedModules, dateStr)
            }

            if (!markdown || markdown.trim().length === 0) {
              throw new Error('Generated markdown is empty')
            }

            // Generate PDF
            sendSSEEvent(controller, {
              type: 'pdf',
              step: 'pdfGeneration',
              status: 'started',
              message: 'Generating PDF document...',
              progress: 96,
            })

            const pdfBuffer = await generatePdfFromMarkdown(markdown, business.name)
            const filename = generatePdfFilename(business.name)

            // Convert PDF to base64 for transmission
            const pdfBase64 = Buffer.from(pdfBuffer).toString('base64')
            const pdfDataUrl = `data:application/pdf;base64,${pdfBase64}`

            // Send completion event with PDF data
            sendSSEEvent(controller, {
              type: 'complete',
              step: 'complete',
              status: 'completed',
              message: 'Export completed successfully',
              progress: 100,
              pdfUrl: pdfDataUrl,
              filename,
            })

            clearInterval(heartbeatInterval)
            controller.close()
          } catch (error) {
            clearInterval(heartbeatInterval)
            sendSSEEvent(controller, {
              type: 'error',
              step: 'export',
              status: 'failed',
              message: error instanceof Error ? error.message : 'Unknown error occurred',
              error: error instanceof Error ? error.message : 'Unknown error',
            })
            controller.close()
          }
        },
      })

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no', // Disable nginx buffering
        },
      })
    }

    // Non-streaming fallback (original behavior)
    let markdown: string
    try {
      // Set timeout for agent generation (5 minutes max)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Markdown generation timeout after 5 minutes')), 5 * 60 * 1000)
      })

      const generationPromise = generateBusinessSummaryMarkdown(
        business,
        wizardData,
        completedModules,
        moduleData,
        qualityLevel
      )

      markdown = await Promise.race([generationPromise, timeoutPromise])
    } catch (markdownError) {
      console.error('Markdown generation error:', markdownError)
      // Use fallback if LLM fails
      const dateStr = business.wizardCompletedAt
        ? new Date(business.wizardCompletedAt).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0]
      markdown = generateFallbackMarkdown(business, wizardData, completedModules, dateStr)
    }

    if (!markdown || markdown.trim().length === 0) {
      throw new Error('Generated markdown is empty')
    }

    // Generate PDF from markdown
    const pdfBuffer = await generatePdfFromMarkdown(markdown, business.name)
    const filename = generatePdfFilename(business.name)

    // Return PDF as blob
    return new Response(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    return handleApiError(error, 'Failed to export business summary')
  }
}

