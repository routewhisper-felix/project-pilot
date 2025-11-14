/**
 * Markdown generation for business summary export
 * 
 * Generates markdown content for business summary documents using AI SDK v6 ToolLoopAgent
 * with multi-step analysis for CXO-ready strategic documents.
 */

import { openai } from '@ai-sdk/openai'
import { ToolLoopAgent, tool, stepCountIs, generateText, streamText } from 'ai'
import { z } from 'zod'
import type { MustFields } from '@/lib/wizard/templates'
import type { BusinessModule } from '@/lib/storage/types'
import type { ExportQualityLevel } from './types'
import { QUALITY_LEVEL_CONFIG } from './types'
import { removeFollowUpPatterns } from '@/lib/modules/generators/utils/guide-cleaner'

interface BusinessSummaryContext {
  businessName: string
  businessDescription: string
  wizardData: MustFields
  completedModules: Array<{ type: string; data: unknown }>
  moduleData: Record<string, unknown>
  dateStr: string
}

// Store for intermediate analysis results
interface AnalysisResults {
  deepAnalysis?: string
  strategicInsights?: string
  marketAnalysis?: string
  differentiationAnalysis?: string
}

const analysisStore = new Map<string, AnalysisResults>()

/**
 * Custom error class for rate limit errors
 */
export class RateLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfter: number | null,
    public readonly requestId: string | null,
    public readonly attemptNumber: number,
    public readonly statusCode: number
  ) {
    super(message)
    this.name = 'RateLimitError'
    Object.setPrototypeOf(this, RateLimitError.prototype)
  }
}

/**
 * Request tracking for rate limit detection
 */
interface RequestLogEntry {
  timestamp: number
  requestId: string
  status: number
  retryAfter: number | null
}

const requestLog: RequestLogEntry[] = []
const REQUEST_LOG_WINDOW_MS = 60000 // 1 minute
const MAX_REQUESTS_PER_MINUTE = 50 // Conservative limit

/**
 * Clean old entries from request log
 */
function cleanRequestLog(): void {
  const now = Date.now()
  const cutoff = now - REQUEST_LOG_WINDOW_MS
  while (requestLog.length > 0 && requestLog[0].timestamp < cutoff) {
    requestLog.shift()
  }
}

/**
 * Get current request rate (requests per minute)
 */
function getCurrentRequestRate(): number {
  cleanRequestLog()
  return requestLog.length
}

/**
 * Add delay if approaching rate limit
 */
async function throttleIfNeeded(): Promise<void> {
  cleanRequestLog()
  const currentRate = getCurrentRequestRate()
  
  // If we're at 80% of limit, add a small delay
  if (currentRate >= MAX_REQUESTS_PER_MINUTE * 0.8) {
    const delayMs = 1000 // 1 second delay
    console.warn('⚠️ Throttling request:', {
      currentRate,
      maxRate: MAX_REQUESTS_PER_MINUTE,
      delayMs,
      timestamp: new Date().toISOString(),
    })
    await new Promise(resolve => setTimeout(resolve, delayMs))
  }
}

/**
 * Create OpenAI provider with comprehensive logging and rate limit handling
 */
export function createLoggedOpenAIProvider(
  model: string,
  context: string = 'default'
): ReturnType<typeof openai> {
  let attemptNumber = 0
  
  return openai(model, {
    fetch: async (url, init) => {
      attemptNumber++
      const requestId = crypto.randomUUID()
      const requestStart = Date.now()
      
      // Throttle if approaching rate limit
      await throttleIfNeeded()
      
      // Check current request rate
      cleanRequestLog()
      const currentRate = getCurrentRequestRate()
      if (currentRate >= MAX_REQUESTS_PER_MINUTE * 0.9) {
        console.warn('⚠️ Approaching rate limit:', {
          context,
          currentRate,
          maxRate: MAX_REQUESTS_PER_MINUTE,
          requestId,
          timestamp: new Date().toISOString(),
        })
      }
      
      // Log request
      console.log('📡 OpenAI API Request:', {
        context,
        requestId,
        attemptNumber,
        url: typeof url === 'string' ? url : url.toString(),
        method: init?.method || 'POST',
        model,
        timestamp: new Date().toISOString(),
        currentRequestRate: currentRate,
        hasBody: !!init?.body,
        bodySize: init?.body ? String(init.body).length : 0,
      })
      
      try {
        const response = await fetch(url, init)
        const duration = Date.now() - requestStart
        const status = response.status
        const headers = Object.fromEntries(response.headers.entries())
        const openaiRequestId = headers['x-request-id'] || null
        const retryAfterHeader = headers['retry-after']
        const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null
        
        // Log response
        console.log('📥 OpenAI API Response:', {
          context,
          requestId,
          attemptNumber,
          openaiRequestId,
          status,
          statusText: response.statusText,
          duration: `${duration}ms`,
          retryAfter,
          timestamp: new Date().toISOString(),
        })
        
        // Track request in log
        requestLog.push({
          timestamp: requestStart,
          requestId,
          status,
          retryAfter,
        })
        
        // Handle rate limit (429) - throw immediately to prevent AI SDK retries
        if (status === 429) {
          const errorMessage = retryAfter
            ? `Rate limit exceeded. Retry after ${retryAfter} seconds.`
            : 'Rate limit exceeded. Please wait before retrying.'
          
          console.error('⚠️ Rate limit detected:', {
            context,
            requestId,
            openaiRequestId,
            attemptNumber,
            retryAfter,
            status,
            timestamp: new Date().toISOString(),
          })
          
          // Throw RateLimitError to prevent AI SDK from retrying
          throw new RateLimitError(
            errorMessage,
            retryAfter,
            openaiRequestId,
            attemptNumber,
            status
          )
        }
        
        // Handle other errors
        if (!response.ok) {
          // Clone response to read body without consuming the original
          const clonedResponse = response.clone()
          let errorBody: unknown = null
          try {
            const text = await clonedResponse.text()
            errorBody = text ? JSON.parse(text) : null
          } catch {
            // Ignore parse errors
          }
          
          console.error('❌ OpenAI API Error:', {
            context,
            requestId,
            openaiRequestId,
            attemptNumber,
            status,
            statusText: response.statusText,
            errorBody,
            timestamp: new Date().toISOString(),
          })
        } else {
          console.log('✅ OpenAI API Success:', {
            context,
            requestId,
            openaiRequestId,
            attemptNumber,
            status,
            duration: `${duration}ms`,
            timestamp: new Date().toISOString(),
          })
        }
        
        return response
      } catch (error) {
        const duration = Date.now() - requestStart
        
        // Re-throw RateLimitError as-is
        if (error instanceof RateLimitError) {
          throw error
        }
        
        // Log other errors
        console.error('❌ OpenAI API Request Failed:', {
          context,
          requestId,
          attemptNumber,
          error: error instanceof Error ? error.message : String(error),
          duration: `${duration}ms`,
          timestamp: new Date().toISOString(),
        })
        
        throw error
      }
    },
  })
}

/**
 * Generate business summary markdown using AI SDK v6 ToolLoopAgent
 * 
 * @param business - Business information
 * @param wizardData - Completed wizard data
 * @param modules - Completed business modules
 * @param moduleData - Module data by type
 * @returns Generated markdown string
 */
export async function generateBusinessSummaryMarkdown(
  business: {
    name: string
    description: string | null
    wizardCompletedAt: Date | null
  },
  wizardData: MustFields,
  modules: BusinessModule[],
  moduleData: Record<string, unknown>,
  qualityLevel: ExportQualityLevel = 'simple'
): Promise<string> {
  const dateStr = business.wizardCompletedAt
    ? new Date(business.wizardCompletedAt).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0]

  // Build comprehensive context for LLM
  const context: BusinessSummaryContext = {
    businessName: business.name,
    businessDescription: business.description || '',
    wizardData,
    completedModules: modules.map((m) => ({
      type: m.type,
      data: m.data,
    })),
    moduleData,
    dateStr,
  }

  // Create unique context ID for this generation
  const contextId = `${business.name}-${dateStr}-${Date.now()}`

  // Get quality level configuration
  const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel]

  try {
    // Create agent with 5 analysis tools
    // Using quality level configuration for model and settings
    // Use logged provider for comprehensive request tracking
    const openaiProvider = createLoggedOpenAIProvider(qualityConfig.model, 'non-streaming-agent')
    
    const agent = new ToolLoopAgent({
      model: openaiProvider,
      providerOptions: {
        openai: {
          reasoningEffort: qualityConfig.reasoningEffort,
          textVerbosity: qualityConfig.textVerbosity,
        },
      },
      tools: {
        deepAnalysis: tool({
          description: 'Perform deep analysis and reasoning on business data. Identify strategic insights, gaps, opportunities, and key findings. This is the first step in generating a comprehensive business summary.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific focus areas for the analysis'),
          }),
          execute: async ({ focus }) => {
            // Perform deep analysis using LLM
            const analysisPrompt = buildDeepAnalysisPrompt(context, focus)
            const analysisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'deepAnalysis'),
              system: 'You are a strategic business analyst. Perform deep analysis and identify strategic insights, gaps, and opportunities.',
              prompt: analysisPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const analysis = analysisResult.text
            analysisStore.set(contextId, { deepAnalysis: analysis })
            return {
              success: true,
              message: 'Deep analysis completed. Strategic insights and gaps identified.',
              analysis,
            }
          },
        }),

        strategicInsights: tool({
          description: 'Generate detailed strategic insights, market positioning, and competitive analysis based on the deep analysis. Build upon previous analysis to create strategic recommendations.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific areas to focus on for strategic insights'),
          }),
          execute: async ({ focus }) => {
            const existing = analysisStore.get(contextId) || {}
            const insightsPrompt = buildStrategicInsightsPrompt(context, existing.deepAnalysis, focus)
            const insightsResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'strategicInsights'),
              system: 'You are a strategic business consultant. Generate detailed strategic insights, market positioning, and competitive analysis.',
              prompt: insightsPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const insights = insightsResult.text
            analysisStore.set(contextId, { ...existing, strategicInsights: insights })
            return {
              success: true,
              message: 'Strategic insights generated. Market positioning and competitive analysis completed.',
              insights,
            }
          },
        }),

        marketAnalysis: tool({
          description: 'Analyze market trends, TAM/SAM/SOM, growth opportunities, and market dynamics. Include relevant statistics and trends with sources where possible.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific market areas to analyze'),
          }),
          execute: async ({ focus }) => {
            const existing = analysisStore.get(contextId) || {}
            const marketPrompt = buildMarketAnalysisPrompt(context, existing, focus)
            const marketResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'marketAnalysis'),
              system: 'You are a market research analyst. Analyze market trends, opportunities, and dynamics with strategic insights.',
              prompt: marketPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const analysis = marketResult.text
            analysisStore.set(contextId, { ...existing, marketAnalysis: analysis })
            return {
              success: true,
              message: 'Market analysis completed. Trends and opportunities identified.',
              analysis,
            }
          },
        }),

        differentiationAnalysis: tool({
          description: 'Analyze competitive advantages, differentiation factors, proof points, and buyer value proposition. Identify unique selling points and evidence.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific differentiation areas to analyze'),
          }),
          execute: async ({ focus }) => {
            const existing = analysisStore.get(contextId) || {}
            const diffPrompt = buildDifferentiationPrompt(context, existing, focus)
            const diffResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'differentiationAnalysis'),
              system: 'You are a competitive strategy analyst. Analyze competitive advantages, differentiation, and buyer value.',
              prompt: diffPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const analysis = diffResult.text
            analysisStore.set(contextId, { ...existing, differentiationAnalysis: analysis })
            return {
              success: true,
              message: 'Differentiation analysis completed. Competitive advantages and proof points identified.',
              analysis,
            }
          },
        }),

        synthesizeDocument: tool({
          description: 'Synthesize all previous analyses into a comprehensive, well-formatted markdown document following the 19-section business summary template. This is the final step that creates the complete document. Return ONLY the complete document - no follow-up questions, no offers to export, no additional text.',
          inputSchema: z.object({
            additionalNotes: z.string().optional().describe('Any additional notes or requirements for the document'),
          }),
          execute: async ({ additionalNotes }) => {
            const existing = analysisStore.get(contextId) || {}
            const synthesisPrompt = buildSynthesisPrompt(context, existing, additionalNotes)
            const synthesisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'synthesizeDocument'),
              system: buildSystemPrompt(),
              prompt: synthesisPrompt,
              maxTokens: qualityConfig.synthesisMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            let markdown = synthesisResult.text
            
            // Clean markdown content using shared utility
            markdown = removeFollowUpPatterns(markdown)
            
            // Clean up analysis store
            analysisStore.delete(contextId)
            return {
              success: true,
              message: 'Document synthesis completed. Full markdown document generated.',
              markdown,
            }
          },
        }),
      },
      stopWhen: stepCountIs(10), // Maximum 10 steps to prevent infinite loops
    })

    // Build comprehensive prompt with all context
    const systemPrompt = buildSystemPrompt()
    const userPrompt = buildUserPrompt(context)

    // Generate using agent
    // Note: GPT-5 is a reasoning model and doesn't support temperature
    // The agent will use the model's providerOptions (reasoningEffort, textVerbosity)
    // We explicitly don't pass temperature to avoid warnings
    
    // Log request details before making the call
    console.log('🚀 Starting agent generation:', {
      model: qualityConfig.model,
      reasoningEffort: qualityConfig.reasoningEffort,
      textVerbosity: qualityConfig.textVerbosity,
      maxTokens: 12000,
      promptLength: userPrompt.length,
      systemPromptLength: systemPrompt.length,
      timestamp: new Date().toISOString(),
      currentRequestRate: getCurrentRequestRate(),
    })
    
    const requestStartTime = Date.now()
    const result = await agent.generate({
      system: systemPrompt,
      prompt: userPrompt,
      maxTokens: 12000,
      // Temperature is not supported for GPT-5 reasoning models
      // The agent uses providerOptions.reasoningEffort instead
    })
    
    const requestDuration = Date.now() - requestStartTime
    console.log('✅ Agent generation completed:', {
      duration: `${requestDuration}ms`,
      hasText: !!result.text,
      textLength: result.text?.length || 0,
      stepsCount: result.steps?.length || 0,
      timestamp: new Date().toISOString(),
      finalRequestRate: getCurrentRequestRate(),
    })

    // Extract markdown from synthesizeDocument tool result
    if (result.steps && result.steps.length > 0) {
      // Look for synthesizeDocument tool call in reverse order
      for (let i = result.steps.length - 1; i >= 0; i--) {
        const step = result.steps[i]
        if (step.toolCalls && step.toolCalls.length > 0) {
          for (const toolCall of step.toolCalls) {
            if (toolCall.toolName === 'synthesizeDocument' && toolCall.result) {
              if (typeof toolCall.result === 'object' && 'markdown' in toolCall.result) {
                let markdown = (toolCall.result as { markdown: string }).markdown
                if (markdown && markdown.trim().length > 0) {
                  // Clean markdown content using shared utility
                  markdown = removeFollowUpPatterns(markdown)
                  
                  return markdown
                }
              }
            }
          }
        }
      }
    }

    // Fallback to result text if available
    if (result.text && result.text.trim().length > 0) {
      let markdown = result.text
      
      // Clean markdown content using shared utility
      markdown = removeFollowUpPatterns(markdown)
      
      return markdown
    }

    // Fallback to enhanced single-call if agent didn't produce markdown
    console.warn('Agent did not produce markdown, falling back to single-call generation')
    const markdown = await generateEnhancedSingleCall(context, qualityLevel)
    
    // Log request summary
    cleanRequestLog()
    const finalRate = getCurrentRequestRate()
    const successfulRequests = requestLog.filter(r => r.status >= 200 && r.status < 300).length
    const rateLimitedRequests = requestLog.filter(r => r.status === 429).length
    const errorRequests = requestLog.filter(r => r.status >= 400 && r.status !== 429).length
    
    console.log('📊 Request Summary (non-streaming):', {
      totalRequests: requestLog.length,
      successfulRequests,
      rateLimitedRequests,
      errorRequests,
      finalRequestRate: finalRate,
      timestamp: new Date().toISOString(),
    })
    
    return markdown
  } catch (error) {
    console.error('Agent generation failed, using fallback template:', error)
    // Clean up on error
    analysisStore.delete(contextId)
    
    // Log error summary
    cleanRequestLog()
    console.error('📊 Error Summary (non-streaming):', {
      totalRequests: requestLog.length,
      rateLimitedRequests: requestLog.filter(r => r.status === 429).length,
      errorRequests: requestLog.filter(r => r.status >= 400).length,
      timestamp: new Date().toISOString(),
    })
    
    return generateFallbackMarkdown(business, wizardData, modules, dateStr)
  }
}

/**
 * Progress event types for SSE streaming
 */
export type ProgressEventType = 'progress' | 'analysis' | 'synthesis' | 'pdf' | 'complete' | 'error'

export interface ProgressEvent {
  type: ProgressEventType
  step?: string
  status?: 'started' | 'completed' | 'failed'
  message?: string
  progress?: number
  result?: string
  error?: string
  pdfUrl?: string
  filename?: string
}

/**
 * Generate business summary markdown with SSE streaming support
 * 
 * @param business - Business information
 * @param wizardData - Completed wizard data
 * @param modules - Completed business modules
 * @param moduleData - Module data by type
 * @param onProgress - Callback for progress events
 * @returns Generated markdown string
 */
export async function generateBusinessSummaryMarkdownStreaming(
  business: {
    name: string
    description: string | null
    wizardCompletedAt: Date | null
  },
  wizardData: MustFields,
  modules: BusinessModule[],
  moduleData: Record<string, unknown>,
  onProgress: (event: ProgressEvent) => void,
  qualityLevel: ExportQualityLevel = 'simple'
): Promise<string> {
  const dateStr = business.wizardCompletedAt
    ? new Date(business.wizardCompletedAt).toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0]

  // Build comprehensive context for LLM
  const context: BusinessSummaryContext = {
    businessName: business.name,
    businessDescription: business.description || '',
    wizardData,
    completedModules: modules.map((m) => ({
      type: m.type,
      data: m.data,
    })),
    moduleData,
    dateStr,
  }

  // Create unique context ID for this generation
  const contextId = `${business.name}-${dateStr}-${Date.now()}`

  try {
    // Send initial progress
    onProgress({
      type: 'progress',
      step: 'initialization',
      status: 'started',
      message: 'Initializing business summary generation...',
      progress: 0,
    })

    // Get quality level configuration
    const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel]

    // Create agent with 5 analysis tools (with progress callbacks)
    // Using quality level configuration for model and settings
    // Use logged provider for comprehensive request tracking
    const openaiProvider = createLoggedOpenAIProvider(qualityConfig.model, 'streaming-agent')
    
    const agent = new ToolLoopAgent({
      model: openaiProvider,
      providerOptions: {
        openai: {
          reasoningEffort: qualityConfig.reasoningEffort,
          textVerbosity: qualityConfig.textVerbosity,
        },
      },
      tools: {
        deepAnalysis: tool({
          description: 'Perform deep analysis and reasoning on business data. Identify strategic insights, gaps, opportunities, and key findings. This is the first step in generating a comprehensive business summary.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific focus areas for the analysis'),
          }),
          execute: async ({ focus }) => {
            onProgress({
              type: 'progress',
              step: 'deepAnalysis',
              status: 'started',
              message: 'Performing deep analysis and reasoning...',
              progress: 10,
            })

            const analysisPrompt = buildDeepAnalysisPrompt(context, focus)
            const analysisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'deepAnalysis'),
              system: 'You are a strategic business analyst. Perform deep analysis and identify strategic insights, gaps, and opportunities.',
              prompt: analysisPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const analysis = analysisResult.text
            analysisStore.set(contextId, { deepAnalysis: analysis })
            
            onProgress({
              type: 'analysis',
              step: 'deepAnalysis',
              status: 'completed',
              message: 'Deep analysis completed',
              progress: 20,
              result: analysis.substring(0, 200) + '...',
            })

            return {
              success: true,
              message: 'Deep analysis completed. Strategic insights and gaps identified.',
              analysis,
            }
          },
        }),

        strategicInsights: tool({
          description: 'Generate detailed strategic insights, market positioning, and competitive analysis based on the deep analysis. Build upon previous analysis to create strategic recommendations.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific areas to focus on for strategic insights'),
          }),
          execute: async ({ focus }) => {
            onProgress({
              type: 'progress',
              step: 'strategicInsights',
              status: 'started',
              message: 'Generating strategic insights and positioning...',
              progress: 30,
            })

            const existing = analysisStore.get(contextId) || {}
            const insightsPrompt = buildStrategicInsightsPrompt(context, existing.deepAnalysis, focus)
            const insightsResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'strategicInsights'),
              system: 'You are a strategic business consultant. Generate detailed strategic insights, market positioning, and competitive analysis.',
              prompt: insightsPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const insights = insightsResult.text
            analysisStore.set(contextId, { ...existing, strategicInsights: insights })
            
            onProgress({
              type: 'analysis',
              step: 'strategicInsights',
              status: 'completed',
              message: 'Strategic insights generated',
              progress: 40,
              result: insights.substring(0, 200) + '...',
            })

            return {
              success: true,
              message: 'Strategic insights generated. Market positioning and competitive analysis completed.',
              insights,
            }
          },
        }),

        marketAnalysis: tool({
          description: 'Analyze market trends, TAM/SAM/SOM, growth opportunities, and market dynamics. Include relevant statistics and trends with sources where possible.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific market areas to analyze'),
          }),
          execute: async ({ focus }) => {
            onProgress({
              type: 'progress',
              step: 'marketAnalysis',
              status: 'started',
              message: 'Analyzing market opportunities and trends...',
              progress: 50,
            })

            const existing = analysisStore.get(contextId) || {}
            const marketPrompt = buildMarketAnalysisPrompt(context, existing, focus)
            const marketResult = await generateText({
              model: createLoggedOpenAIProvider('gpt-5-mini', 'marketAnalysis-fallback'),
              system: 'You are a market research analyst. Analyze market trends, opportunities, and dynamics with strategic insights.',
              prompt: marketPrompt,
              maxTokens: 2000,
              providerOptions: {
                openai: {
                  reasoningEffort: 'low',
                  textVerbosity: 'low',
                },
              },
            })

            const analysis = marketResult.text
            analysisStore.set(contextId, { ...existing, marketAnalysis: analysis })
            
            onProgress({
              type: 'analysis',
              step: 'marketAnalysis',
              status: 'completed',
              message: 'Market analysis completed',
              progress: 60,
              result: analysis.substring(0, 200) + '...',
            })

            return {
              success: true,
              message: 'Market analysis completed. Trends and opportunities identified.',
              analysis,
            }
          },
        }),

        differentiationAnalysis: tool({
          description: 'Analyze competitive advantages, differentiation factors, proof points, and buyer value proposition. Identify unique selling points and evidence.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific differentiation areas to analyze'),
          }),
          execute: async ({ focus }) => {
            onProgress({
              type: 'progress',
              step: 'differentiationAnalysis',
              status: 'started',
              message: 'Analyzing competitive advantages and differentiation...',
              progress: 70,
            })

            const existing = analysisStore.get(contextId) || {}
            const diffPrompt = buildDifferentiationPrompt(context, existing, focus)
            const diffResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'differentiationAnalysis'),
              system: 'You are a competitive strategy analyst. Analyze competitive advantages, differentiation, and buyer value.',
              prompt: diffPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const analysis = diffResult.text
            analysisStore.set(contextId, { ...existing, differentiationAnalysis: analysis })
            
            onProgress({
              type: 'analysis',
              step: 'differentiationAnalysis',
              status: 'completed',
              message: 'Differentiation analysis completed',
              progress: 80,
              result: analysis.substring(0, 200) + '...',
            })

            return {
              success: true,
              message: 'Differentiation analysis completed. Competitive advantages and proof points identified.',
              analysis,
            }
          },
        }),

        synthesizeDocument: tool({
          description: 'Synthesize all previous analyses into a comprehensive, well-formatted markdown document following the 19-section business summary template. This is the final step that creates the complete document.',
          inputSchema: z.object({
            additionalNotes: z.string().optional().describe('Any additional notes or requirements for the document'),
          }),
          execute: async ({ additionalNotes }) => {
            onProgress({
              type: 'synthesis',
              step: 'synthesizeDocument',
              status: 'started',
              message: 'Synthesizing complete document...',
              progress: 85,
            })

            const existing = analysisStore.get(contextId) || {}
            const synthesisPrompt = buildSynthesisPrompt(context, existing, additionalNotes)
            const synthesisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'synthesizeDocument'),
              system: buildSystemPrompt(),
              prompt: synthesisPrompt,
              maxTokens: qualityConfig.synthesisMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            let markdown = synthesisResult.text
            
            // Clean markdown content using shared utility
            markdown = removeFollowUpPatterns(markdown)
            
            // Clean up analysis store
            analysisStore.delete(contextId)
            
            onProgress({
              type: 'synthesis',
              step: 'synthesizeDocument',
              status: 'completed',
              message: 'Document synthesis completed',
              progress: 95,
            })

            return {
              success: true,
              message: 'Document synthesis completed. Full markdown document generated.',
              markdown,
            }
          },
        }),
      },
      stopWhen: stepCountIs(10),
    })

    // Build comprehensive prompt with all context
    const systemPrompt = buildSystemPrompt()
    const userPrompt = buildUserPrompt(context)

    // Generate using agent
    // Note: GPT-5 is a reasoning model and doesn't support temperature
    // The agent will use the model's providerOptions (reasoningEffort, textVerbosity)
    // We explicitly don't pass temperature to avoid warnings
    
    // Log request details before making the call
    console.log('🚀 Starting agent generation:', {
      model: qualityConfig.model,
      reasoningEffort: qualityConfig.reasoningEffort,
      textVerbosity: qualityConfig.textVerbosity,
      maxTokens: 12000,
      promptLength: userPrompt.length,
      systemPromptLength: systemPrompt.length,
      timestamp: new Date().toISOString(),
      currentRequestRate: getCurrentRequestRate(),
    })
    
    const requestStartTime = Date.now()
    const result = await agent.generate({
      system: systemPrompt,
      prompt: userPrompt,
      maxTokens: 12000,
      // Temperature is not supported for GPT-5 reasoning models
      // The agent uses providerOptions.reasoningEffort instead
    })
    
    const requestDuration = Date.now() - requestStartTime
    console.log('✅ Agent generation completed:', {
      duration: `${requestDuration}ms`,
      hasText: !!result.text,
      textLength: result.text?.length || 0,
      stepsCount: result.steps?.length || 0,
      timestamp: new Date().toISOString(),
      finalRequestRate: getCurrentRequestRate(),
    })

    // Extract markdown from synthesizeDocument tool result
    let markdown: string | null = null
    if (result.steps && result.steps.length > 0) {
      // Look for synthesizeDocument tool call in reverse order
      for (let i = result.steps.length - 1; i >= 0; i--) {
        const step = result.steps[i]
        if (step.toolCalls && step.toolCalls.length > 0) {
          for (const toolCall of step.toolCalls) {
            if (toolCall.toolName === 'synthesizeDocument' && toolCall.result) {
              if (typeof toolCall.result === 'object' && 'markdown' in toolCall.result) {
                markdown = (toolCall.result as { markdown: string }).markdown
                if (markdown && markdown.trim().length > 0) {
                  // Clean markdown content using shared utility
                  markdown = removeFollowUpPatterns(markdown)
                  break
                }
              }
            }
          }
        }
        if (markdown) break
      }
    }

    // Fallback to result text if available
    if (!markdown && result.text && result.text.trim().length > 0) {
      markdown = result.text
      
      // Clean markdown content using shared utility
      markdown = removeFollowUpPatterns(markdown)
    }

    // Fallback to enhanced single-call if agent didn't produce markdown
    if (!markdown) {
      console.warn('Agent did not produce markdown, falling back to single-call generation')
      onProgress({
        type: 'progress',
        step: 'fallback',
        status: 'started',
        message: 'Using fallback generation method...',
        progress: 90,
      })
      markdown = await generateEnhancedSingleCall(context)
    }

    // Log request summary
    cleanRequestLog()
    const finalRate = getCurrentRequestRate()
    const successfulRequests = requestLog.filter(r => r.status >= 200 && r.status < 300).length
    const rateLimitedRequests = requestLog.filter(r => r.status === 429).length
    const errorRequests = requestLog.filter(r => r.status >= 400 && r.status !== 429).length
    
    console.log('📊 Request Summary:', {
      totalRequests: requestLog.length,
      successfulRequests,
      rateLimitedRequests,
      errorRequests,
      finalRequestRate: finalRate,
      timestamp: new Date().toISOString(),
    })
    
    return markdown
  } catch (error) {
    console.error('Agent generation failed:', error)
    // Clean up on error
    analysisStore.delete(contextId)
    
    // Handle RateLimitError specifically
    if (error instanceof RateLimitError) {
      const retryAfterSeconds = error.retryAfter || 60 // Default to 60 seconds if not provided
      const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60)
      
      console.error('⚠️ Rate limit error caught:', {
        retryAfter: error.retryAfter,
        retryAfterSeconds,
        retryAfterMinutes,
        requestId: error.requestId,
        attemptNumber: error.attemptNumber,
        statusCode: error.statusCode,
        currentRequestRate: getCurrentRequestRate(),
        timestamp: new Date().toISOString(),
      })
      
      // Send progress event with retry information
      onProgress({
        type: 'progress',
        step: 'generation',
        status: 'failed',
        message: `Rate limit exceeded. Please wait ${retryAfterMinutes} minute${retryAfterMinutes !== 1 ? 's' : ''} and try again. Using fallback template...`,
        error: `Rate limit: Retry after ${retryAfterSeconds} seconds. Request ID: ${error.requestId || 'unknown'}`,
        progress: 85,
      })
      
      // Re-throw to let route handler know it's a rate limit
      throw error
    }
    
    // Extract error message from nested AI SDK errors
    let errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    const lastError = (error as any)?.lastError
    if (lastError && lastError instanceof Error) {
      errorMessage = lastError.message
    }
    
    // Distinguish between rate limit (429) and quota/billing (402/403) errors
    // Note: OpenAI returns statusCode 429 with errorCode 'insufficient_quota' for rate limits
    // So we prioritize statusCode over errorCode
    const statusCode = (error as any)?.statusCode || (lastError as any)?.statusCode
    const errorType = (error as any)?.data?.error?.type || (lastError as any)?.data?.error?.type
    const errorCode = (error as any)?.data?.error?.code || (lastError as any)?.data?.error?.code
    const retryAfterHeader = (error as any)?.responseHeaders?.['retry-after'] || (lastError as any)?.responseHeaders?.['retry-after']
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : null
    
    // Status code 429 is ALWAYS a rate limit, regardless of error code
    const isRateLimit = statusCode === 429
    // Quota/billing errors are 402/403, NOT 429 (even if errorCode says 'insufficient_quota')
    const isQuotaError = (statusCode === 402 || statusCode === 403) && !isRateLimit
    
    // Log detailed error information
    console.error('OpenAI API Error Details:', {
      statusCode,
      errorType,
      errorCode,
      errorMessage,
      isRateLimit,
      isQuotaError,
      retryAfter,
      url: (error as any)?.url || (lastError as any)?.url,
      requestId: (error as any)?.responseHeaders?.['x-request-id'] || (lastError as any)?.responseHeaders?.['x-request-id'],
      currentRequestRate: getCurrentRequestRate(),
      timestamp: new Date().toISOString(),
    })
    
    // Send progress event (not error) for recoverable errors - route handler will send error event
    // This prevents duplicate error messages
    if (isRateLimit) {
      // Rate limit error (429) - too many requests
      const retryAfterSeconds = retryAfter || 60
      const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60)
      onProgress({
        type: 'progress',
        step: 'generation',
        status: 'failed',
        message: `Rate limit exceeded. Please wait ${retryAfterMinutes} minute${retryAfterMinutes !== 1 ? 's' : ''} and try again. Using fallback template...`,
        error: `Rate limit: Retry after ${retryAfterSeconds} seconds`,
        progress: 85,
      })
    } else if (isQuotaError) {
      // Quota/billing error (402/403) - no credits
      onProgress({
        type: 'progress',
        step: 'generation',
        status: 'failed',
        message: 'OpenAI API quota/billing issue. Please check your account. Using fallback template...',
        error: errorMessage,
        progress: 85,
      })
    } else {
      // For non-recoverable errors, send error event
      onProgress({
        type: 'error',
        step: 'generation',
        status: 'failed',
        message: 'AI generation failed. Using fallback template.',
        error: errorMessage,
        progress: 85,
      })
    }
    
    throw error
  }
}

/**
 * Build system prompt for AI agent
 */
function buildSystemPrompt(): string {
  return `You are an expert business consultant and strategic advisor specializing in creating comprehensive Business Summary Documents for CXO-level strategic decision-making. Your documents are used by executive teams to make critical roadmap and strategic decisions.

Your task is to use the available tools to perform deep analysis and generate a complete Business Summary Document following a structured 19-section template. The document must be:
- Investor- and buyer-ready
- Designed for executive decision-making
- Highly detailed with strategic insights
- Rich in formatting and presentation
- Actionable and evidence-based

CRITICAL: When using synthesizeDocument tool, you MUST return ONLY the complete Business Summary Document. Do NOT ask follow-up questions, do NOT offer to create additional documents, do NOT ask what the user would like next. Simply return the full, complete Business Summary Document with all 19 sections. If you need to answer questions yourself, do so within the document content itself.

WORKFLOW:
1. Start with deepAnalysis tool to perform comprehensive analysis
2. Use strategicInsights tool to generate positioning and competitive insights
3. Use marketAnalysis tool to analyze market opportunities and trends
4. Use differentiationAnalysis tool to identify competitive advantages
5. Finally, use synthesizeDocument tool to create the complete markdown document

IMPORTANT FOR MARKDOWN FORMATTING:
- Use rich markdown with proper formatting:
  - Headers (# for H1, ## for H2, ### for H3, #### for H4)
  - Bullet points (- or *) and numbered lists (1. 2. 3.)
  - Tables (| column | column |) for comparisons
  - Bold (**text**) for emphasis
  - Italic (*text*) for quotes and emphasis
  - Underline (use HTML <u>text</u> or markdown emphasis)
  - Blockquotes (> text) for strategic quotes
  - Code blocks (\`\`\`code\`\`\`) when needed
- Mix paragraphs, lists, tables, and quotes for variety
- Use detailed narratives, not just bullet points
- Include strategic insights and recommendations
- Add actionable next steps

The document must follow this exact structure with all 19 sections:

0) Metadata
1) Overview: What [PRODUCT_NAME] Is
2) Offerings (Products & Services)
3) Operating Layers (Optional but encouraged)
4) The Origin Story (Narrative)
5) Target Audience (ICP)
6) Personas (for Positioning & Messaging)
7) Market Opportunity & Trends
8) Differentiation
9) Product Description (Tiers / Plans)
10) Product Roadmap (Time-bound)
11) Go-to-Market Journey
12) Pricing Strategy Options
13) Summary Value Proposition
14) Strategic Focus (Next 6–12 Months)
15) Website & CTA Strategy
16) Detailed Feature Breakdown (Appendix)
17) Evidence & Sources
18) Validation Checklist (for Product Pilot)
19) Red Flags (Auto-Detect)

For each section, provide detailed narratives, strategic insights, and actionable recommendations. Use the provided business data and module data comprehensively. If information is missing, provide reasonable strategic inferences based on available data.

Generate professional, CXO-ready markdown that will render beautifully as a PDF.`
}

/**
 * Build prompt for deep analysis tool
 */
function buildDeepAnalysisPrompt(context: BusinessSummaryContext, focus?: string): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData } = context
  return `Perform deep analysis and reasoning on this business:

**Business:** ${businessName}
${businessDescription ? `**Description:** ${businessDescription}\n` : ''}
**Core Data:**
- Offering: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Customer Need: ${wizardData.coreCustomerNeedOrDesire}
- Value Proposition: ${wizardData.valueProposition}
- Goals: ${wizardData.shortTermBusinessGoals}

**Modules:** ${completedModules.length > 0 ? JSON.stringify(moduleData, null, 2) : 'None'}

${focus ? `**Focus Areas:** ${focus}\n` : ''}

Analyze and identify:
1. Strategic insights and opportunities
2. Key gaps and challenges
3. Strengths and competitive advantages
4. Market positioning insights
5. Strategic recommendations

Provide comprehensive analysis with detailed reasoning.`
}

/**
 * Build prompt for strategic insights tool
 */
function buildStrategicInsightsPrompt(context: BusinessSummaryContext, deepAnalysis?: string, focus?: string): string {
  const { businessName, wizardData } = context
  return `Generate strategic insights and positioning for: ${businessName}

${deepAnalysis ? `**Previous Deep Analysis:**\n${deepAnalysis}\n` : ''}
**Core Business Data:**
- Offering: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Value Proposition: ${wizardData.valueProposition}

${focus ? `**Focus Areas:** ${focus}\n` : ''}

Generate:
1. Strategic market positioning
2. Competitive landscape analysis
3. Strategic recommendations
4. Go-to-market insights
5. Growth opportunities

Build upon the deep analysis to create actionable strategic insights.`
}

/**
 * Build prompt for market analysis tool
 */
function buildMarketAnalysisPrompt(context: BusinessSummaryContext, existing: AnalysisResults, focus?: string): string {
  const { businessName, wizardData } = context
  return `Analyze market opportunities for: ${businessName}

${existing.deepAnalysis ? `**Deep Analysis:**\n${existing.deepAnalysis}\n` : ''}
${existing.strategicInsights ? `**Strategic Insights:**\n${existing.strategicInsights}\n` : ''}
**Target Market:** ${wizardData.targetMarket}
**Customer Need:** ${wizardData.coreCustomerNeedOrDesire}

${focus ? `**Focus Areas:** ${focus}\n` : ''}

Analyze:
1. Market trends and dynamics
2. TAM/SAM/SOM estimates (if possible)
3. Growth opportunities
4. Market risks and challenges
5. Competitive market landscape

Include relevant statistics and trends. Provide strategic market insights.`
}

/**
 * Build prompt for differentiation analysis tool
 */
function buildDifferentiationPrompt(context: BusinessSummaryContext, existing: AnalysisResults, focus?: string): string {
  const { businessName, wizardData } = context
  return `Analyze competitive differentiation for: ${businessName}

${existing.deepAnalysis ? `**Deep Analysis:**\n${existing.deepAnalysis}\n` : ''}
${existing.strategicInsights ? `**Strategic Insights:**\n${existing.strategicInsights}\n` : ''}
${existing.marketAnalysis ? `**Market Analysis:**\n${existing.marketAnalysis}\n` : ''}
**Value Proposition:** ${wizardData.valueProposition}
**Target Market:** ${wizardData.targetMarket}

${focus ? `**Focus Areas:** ${focus}\n` : ''}

Analyze:
1. Unique competitive advantages
2. Differentiation factors
3. Proof points and evidence
4. Buyer value proposition
5. Competitive positioning

Identify what makes this business unique and valuable to buyers.`
}

/**
 * Build prompt for document synthesis tool
 */
function buildSynthesisPrompt(context: BusinessSummaryContext, existing: AnalysisResults, additionalNotes?: string): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData, dateStr } = context
  return `Synthesize all analyses into a comprehensive Business Summary Document for: ${businessName}

**Business Information:**
- Name: ${businessName}
${businessDescription ? `- Description: ${businessDescription}\n` : ''}
- Date: ${dateStr}

**Wizard Data:**
- Offering: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Customer Need: ${wizardData.coreCustomerNeedOrDesire}
- Value Proposition: ${wizardData.valueProposition}
- Goals: ${wizardData.shortTermBusinessGoals}

**Completed Modules:**
${completedModules.length > 0 
  ? completedModules.map((m) => `- ${m.type}: ${JSON.stringify(m.data, null, 2)}`).join('\n')
  : 'None'}

**Previous Analyses:**
${existing.deepAnalysis ? `**Deep Analysis:**\n${existing.deepAnalysis}\n` : ''}
${existing.strategicInsights ? `**Strategic Insights:**\n${existing.strategicInsights}\n` : ''}
${existing.marketAnalysis ? `**Market Analysis:**\n${existing.marketAnalysis}\n` : ''}
${existing.differentiationAnalysis ? `**Differentiation Analysis:**\n${existing.differentiationAnalysis}\n` : ''}

${additionalNotes ? `**Additional Notes:** ${additionalNotes}\n` : ''}

Create a complete markdown document with all 19 sections:
0) Metadata
1) Overview: What [PRODUCT_NAME] Is
2) Offerings (Products & Services)
3) Operating Layers
4) The Origin Story (Narrative)
5) Target Audience (ICP)
6) Personas (for Positioning & Messaging)
7) Market Opportunity & Trends
8) Differentiation
9) Product Description (Tiers / Plans)
10) Product Roadmap (Time-bound)
11) Go-to-Market Journey
12) Pricing Strategy Options
13) Summary Value Proposition
14) Strategic Focus (Next 6–12 Months)
15) Website & CTA Strategy
16) Detailed Feature Breakdown (Appendix)
17) Evidence & Sources
18) Validation Checklist (for Product Pilot)
19) Red Flags (Auto-Detect)

CRITICAL: Return ONLY the complete Business Summary Document. Do NOT include:
- Follow-up questions
- Offers to export or create additional documents
- Questions about what the user would like next
- Any text beyond the document itself

Simply provide the full, complete Business Summary Document with all 19 sections. Use rich markdown formatting (bold, italic, tables, lists, quotes, underline). Include detailed narratives, strategic insights, and actionable recommendations. Make it CXO-ready.`
}

/**
 * Build user prompt for AI agent
 */
function buildUserPrompt(context: BusinessSummaryContext): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData, dateStr } = context

  return `Generate a comprehensive, CXO-ready Business Summary Document for strategic decision-making.

**Business Information:**
- Business Name: ${businessName}
${businessDescription ? `- Description: ${businessDescription}\n` : ''}
- Document Date: ${dateStr}

**Wizard Data (Core Business Information):**
- Business/Offering Name: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Core Customer Need/Desire: ${wizardData.coreCustomerNeedOrDesire}
- Value Proposition: ${wizardData.valueProposition}
- Short-Term Business Goals: ${wizardData.shortTermBusinessGoals}

**Completed Modules:**
${completedModules.length > 0 
  ? completedModules.map((m) => `- ${m.type}: ${JSON.stringify(m.data, null, 2)}`).join('\n')
  : 'No completed modules available'}

**Module Data Summary:**
${Object.keys(moduleData).length > 0
  ? Object.entries(moduleData).map(([type, data]) => `- ${type}: ${JSON.stringify(data, null, 2)}`).join('\n')
  : 'No module data available'}

**INSTRUCTIONS:**
1. Start by using the deepAnalysis tool to perform comprehensive analysis of the business data
2. Then use strategicInsights tool to generate strategic positioning and competitive insights
3. Use marketAnalysis tool to analyze market opportunities, trends, and sizing
4. Use differentiationAnalysis tool to identify competitive advantages and proof points
5. Finally, use synthesizeDocument tool to create the complete markdown document with all 19 sections

**REQUIREMENTS FOR FINAL DOCUMENT:**
- Include detailed narratives, not just bullet points
- Add strategic insights and recommendations throughout
- Include market research and trends with sources where possible
- Provide actionable next steps and risk mitigation strategies
- Use rich markdown formatting (bold, italic, tables, lists, quotes, etc.)
- Ensure content is CXO-ready and suitable for strategic decision-making
- Follow the exact 19-section structure
- Make each section comprehensive and valuable

**CRITICAL: When you complete the document using synthesizeDocument tool, return ONLY the complete Business Summary Document. Do NOT ask follow-up questions, do NOT offer to export or create additional documents, do NOT ask what the user would like next. The synthesizeDocument tool should return the complete document and nothing else.**

Begin by calling the deepAnalysis tool to start the analysis process.`
}

/**
 * Enhanced single-call generation as fallback
 */
async function generateEnhancedSingleCall(
  context: BusinessSummaryContext,
  qualityLevel: ExportQualityLevel = 'simple'
): Promise<string> {
  const { businessName, businessDescription, wizardData, completedModules, moduleData, dateStr } = context

  const systemPrompt = `You are an expert business consultant creating comprehensive Business Summary Documents for CXO-level strategic decision-making.

Generate a complete Business Summary Document following a structured 19-section template. The document must be:
- Highly detailed with strategic insights
- Rich in markdown formatting (bold, italic, tables, lists, quotes)
- CXO-ready and actionable
- Professional and investor-ready

CRITICAL: Return ONLY the complete Business Summary Document. Do NOT ask follow-up questions, do NOT offer to export or create additional documents, do NOT ask what the user would like next. Simply return the full, complete Business Summary Document with all 19 sections.

Use detailed narratives, not just bullet points. Include strategic insights, market analysis, and actionable recommendations.`

  const userPrompt = `Generate a comprehensive Business Summary Document for:

**Business Name:** ${businessName}
${businessDescription ? `**Description:** ${businessDescription}\n` : ''}
**Date:** ${dateStr}

**Wizard Data:**
- Business/Offering Name: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Core Customer Need: ${wizardData.coreCustomerNeedOrDesire}
- Value Proposition: ${wizardData.valueProposition}
- Short-Term Business Goals: ${wizardData.shortTermBusinessGoals}

**Completed Modules:**
${completedModules.length > 0 
  ? completedModules.map((m) => `- ${m.type}: ${JSON.stringify(m.data, null, 2)}`).join('\n')
  : 'No completed modules'}

Generate the complete document with all 19 sections, using rich markdown formatting and detailed narratives.

CRITICAL: Return ONLY the complete Business Summary Document. Do NOT ask follow-up questions, do NOT offer to export or create additional documents, do NOT ask what the user would like next. Simply return the full, complete Business Summary Document with all 19 sections.`

  const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel]

  try {
    const result = await generateText({
      model: createLoggedOpenAIProvider(qualityConfig.model, 'enhancedSingleCall'),
      system: systemPrompt,
      prompt: userPrompt,
      maxTokens: qualityConfig.synthesisMaxTokens,
      providerOptions: {
        openai: {
          reasoningEffort: qualityConfig.reasoningEffort,
          textVerbosity: qualityConfig.textVerbosity,
        },
      },
    })

    let markdown = result.text
    
    // Clean markdown content using shared utility
    markdown = removeFollowUpPatterns(markdown)
    
    return markdown
  } catch (error) {
    console.error('Enhanced single-call generation failed:', error)
    
    // Handle RateLimitError
    if (error instanceof RateLimitError) {
      const retryAfterSeconds = error.retryAfter || 60
      console.error('⚠️ Rate limit in enhanced single-call:', {
        retryAfter: error.retryAfter,
        retryAfterSeconds,
        requestId: error.requestId,
        attemptNumber: error.attemptNumber,
        timestamp: new Date().toISOString(),
      })
    }
    
    throw error
  }
}

/**
 * Generate fallback markdown when AI generation fails
 * 
 * @param business - Business information
 * @param wizardData - Completed wizard data
 * @param modules - Completed business modules
 * @param dateStr - Date string for document
 * @returns Fallback markdown string
 */
export function generateFallbackMarkdown(
  business: {
    name: string
    description: string | null
  },
  wizardData: MustFields,
  modules: BusinessModule[],
  dateStr: string
): string {
  return `# Business Summary Document

## 0) Metadata

**Company / Product:** ${business.name}

**Date / Version:** ${dateStr} / v1.0

**Prepared by:** Business Owner

**Intended audience:** Internal / Investors / Partners

---

## 1) Overview: What ${business.name} Is

**One-liner (value-first):**
${wizardData.businessOrOfferingName} helps ${wizardData.targetMarket} achieve their goals by ${wizardData.valueProposition}.

**Short paragraph:**
${business.description || wizardData.valueProposition}

**Offerings summary:**
- ${wizardData.businessOrOfferingName}

---

## 2) Offerings (Products & Services)

**Products:**
- ${wizardData.businessOrOfferingName}: ${wizardData.valueProposition}

---

## 3) Operating Layers

*Information not yet available*

---

## 4) The Origin Story (Narrative)

**Founding insight:** ${wizardData.coreCustomerNeedOrDesire}

**Key milestones:** ${wizardData.shortTermBusinessGoals}

---

## 5) Target Audience (ICP)

**Primary ICP:** ${wizardData.targetMarket}

**Firmographics / Demographics:** *To be defined*

**Behavioral traits:** *To be defined*

**Pain triggers:** ${wizardData.coreCustomerNeedOrDesire}

**Scale / TAM note:** *To be defined*

---

## 6) Personas (for Positioning & Messaging)

${modules.find((m) => m.type === 'persona-generation') ? 'See completed Persona Generation module for detailed personas.' : '*Personas not yet generated*'}

---

## 7) Market Opportunity & Trends

*Market research data not yet available*

---

## 8) Differentiation

| Differentiation Claim | Evidence / Proof | Why it Matters to Buyer |
|----------------------|------------------|-------------------------|
| ${wizardData.valueProposition} | *To be developed* | *To be defined* |

---

## 9) Product Description (Tiers / Plans)

*Product tiers and plans not yet defined*

---

## 10) Product Roadmap (Time-bound)

**Phase 1 (0–3 months):** ${wizardData.shortTermBusinessGoals}

**Phase 2 (3–6 months):** *To be defined*

**Phase 3 (6–12 months):** *To be defined*

---

## 11) Go-to-Market Journey

*Go-to-market strategy not yet defined*

---

## 12) Pricing Strategy Options

*Pricing strategy not yet defined*

---

## 13) Summary Value Proposition

**Single sentence:**
${wizardData.businessOrOfferingName} helps ${wizardData.targetMarket} ${wizardData.coreCustomerNeedOrDesire} by ${wizardData.valueProposition}.

**Short paragraph:**
${wizardData.valueProposition}

---

## 14) Strategic Focus (Next 6–12 Months)

**North Star:** ${wizardData.shortTermBusinessGoals}

**Top 3 Priorities:**
- ${wizardData.shortTermBusinessGoals}
- *To be defined*
- *To be defined*

**Key Risks & Mitigations:**
- *To be identified*

---

## 15) Website & CTA Strategy

*Website and CTA strategy not yet defined*

---

## 16) Detailed Feature Breakdown (Appendix)

*Feature breakdown not yet available*

---

## 17) Evidence & Sources

*Sources and evidence to be added*

---

## 18) Validation Checklist (for Product Pilot)

- [ ] Overview one-liner is value-first and buyer-centric
- [ ] ICP matches persona and distribution plans
- [ ] Differentiation claims have evidence
- [ ] Roadmap phases map to GTM milestones
- [ ] Pricing aligns to value levers and ICP budgets
- [ ] No contradictions across sections

---

## 19) Red Flags (Auto-Detect)

*No red flags detected at this time*

---

*Document generated on ${dateStr}*
`
}

