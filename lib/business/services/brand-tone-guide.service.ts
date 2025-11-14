/**
 * Brand Tone Guide generation service
 * 
 * Generates brand voice and tone guide content using AI SDK v6 ToolLoopAgent
 * with multi-step analysis for comprehensive brand guidelines.
 */

import { openai } from '@ai-sdk/openai'
import { ToolLoopAgent, tool, stepCountIs, generateText } from 'ai'
import { z } from 'zod'
import type { MustFields } from '@/lib/wizard/templates'
import type { BusinessModule } from '@/lib/storage/types'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { QUALITY_LEVEL_CONFIG } from '@/lib/business/export/types'
import { createLoggedOpenAIProvider } from '@/lib/business/export/markdown-generator'

interface BrandToneGuideContext {
  businessName: string
  businessDescription: string
  wizardData: MustFields
  completedModules: Array<{ type: string; data: unknown }>
  moduleData: Record<string, unknown>
  dateStr: string
}

// Store for intermediate analysis results
interface BrandAnalysisResults {
  brandVoiceAnalysis?: string
  toneMapping?: string
  phraseBankGeneration?: string
}

const analysisStore = new Map<string, BrandAnalysisResults>()

/**
 * Generate Brand Tone Guide content
 */
export async function generateBrandToneGuide(
  business: {
    name: string
    description: string | null
    wizardCompletedAt: Date | null
  },
  wizardData: MustFields,
  modules: BusinessModule[],
  moduleData: Record<string, unknown>,
  qualityLevel: ExportQualityLevel = 'simple'
): Promise<Record<string, unknown>> {
  const businessName = business.name
  const businessDescription = business.description || ''
  const dateStr = business.wizardCompletedAt
    ? new Date(business.wizardCompletedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })

  const completedModules = modules
    .filter((m) => m.status === 'completed')
    .map((m) => ({ type: m.type, data: m.data }))

  const context: BrandToneGuideContext = {
    businessName,
    businessDescription,
    wizardData,
    completedModules,
    moduleData,
    dateStr,
  }

  const contextId = `${businessName}-${dateStr}-${Date.now()}`
  analysisStore.set(contextId, {})

  // Get quality level configuration
  const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel]

  try {
    // Create agent with reasoning tools
    const openaiProvider = createLoggedOpenAIProvider(qualityConfig.model, 'brand-tone-guide-agent')
    
    const agent = new ToolLoopAgent({
      model: openaiProvider,
      providerOptions: {
        openai: {
          reasoningEffort: qualityConfig.reasoningEffort,
          textVerbosity: qualityConfig.textVerbosity,
        },
      },
      tools: {
        brandVoiceAnalysis: tool({
          description: 'Analyze brand voice from business data. Identify core brand voice, pillars, and proof anchors. This is the first step in generating a comprehensive brand tone guide.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific focus areas for the analysis'),
          }),
          execute: async ({ focus }) => {
            const analysisPrompt = buildBrandVoiceAnalysisPrompt(context, focus)
            const analysisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'brandVoiceAnalysis'),
              system: 'You are an expert brand strategist. Analyze brand voice and identify core voice characteristics, pillars, and proof anchors.',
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
            const current = analysisStore.get(contextId) || {}
            analysisStore.set(contextId, { ...current, brandVoiceAnalysis: analysis })

            return {
              success: true,
              message: 'Brand voice analysis completed. Core voice characteristics identified.',
              analysis,
            }
          },
        }),

        toneMapping: tool({
          description: 'Map tone to different channels and personas. Create tone mix configurations for default and channel-specific contexts.',
          inputSchema: z.object({
            channels: z.array(z.string()).optional().describe('Specific channels to map tone for'),
          }),
          execute: async ({ channels }) => {
            const toneMappingPrompt = buildToneMappingPrompt(context, channels)
            const toneMappingResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'toneMapping'),
              system: 'You are an expert brand strategist. Map brand tone to different channels and personas, creating appropriate tone mixes.',
              prompt: toneMappingPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const toneMapping = toneMappingResult.text
            const current = analysisStore.get(contextId) || {}
            analysisStore.set(contextId, { ...current, toneMapping })

            return {
              success: true,
              message: 'Tone mapping completed. Channel-specific tone mixes created.',
              toneMapping,
            }
          },
        }),

        phraseBankGeneration: tool({
          description: 'Generate lexicon and phrase bank. Create preferred phrases, avoided phrases, signature phrases, and value frames.',
          inputSchema: z.object({
            focus: z.string().optional().describe('Specific focus areas for phrase generation'),
          }),
          execute: async ({ focus }) => {
            const phraseBankPrompt = buildPhraseBankPrompt(context, focus)
            const phraseBankResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'phraseBankGeneration'),
              system: 'You are an expert brand strategist. Generate lexicon and phrase bank with preferred phrases, avoided phrases, signature phrases, and value frames.',
              prompt: phraseBankPrompt,
              maxTokens: qualityConfig.intermediateMaxTokens,
              providerOptions: {
                openai: {
                  reasoningEffort: qualityConfig.reasoningEffort,
                  textVerbosity: qualityConfig.textVerbosity,
                },
              },
            })

            const phraseBank = phraseBankResult.text
            const current = analysisStore.get(contextId) || {}
            analysisStore.set(contextId, { ...current, phraseBankGeneration: phraseBank })

            return {
              success: true,
              message: 'Phrase bank generation completed. Lexicon and phrases created.',
              phraseBank,
            }
          },
        }),

        synthesizeGuide: tool({
          description: 'Synthesize complete brand tone guide document. Create the final comprehensive guide with all sections including metadata, core voice, tone mix, audience tuning, voice traits, lexicon, style mechanics, tone shifts, examples, microcopy, and governance.',
          inputSchema: z.object({
            additionalNotes: z.string().optional().describe('Additional notes or requirements for the guide'),
          }),
          execute: async ({ additionalNotes }) => {
            const existing = analysisStore.get(contextId) || {}
            const synthesisPrompt = buildSynthesisPrompt(context, existing, additionalNotes)
            const synthesisResult = await generateText({
              model: createLoggedOpenAIProvider(qualityConfig.model, 'synthesizeGuide'),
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

            const guide = synthesisResult.text
            return {
              success: true,
              message: 'Brand tone guide synthesized. Complete guide document created.',
              guide,
            }
          },
        }),
      },
      maxSteps: 10,
      stepCount: stepCountIs(4),
    })

    const userPrompt = buildUserPrompt(context)

    const requestStartTime = Date.now()
    const result = await agent.generate({
      system: buildSystemPrompt(),
      prompt: userPrompt,
      maxTokens: qualityConfig.synthesisMaxTokens,
    })
    

    // Extract guide from synthesizeGuide tool result
    let guide: string | undefined = undefined
    
    // Look for synthesizeGuide tool call in result steps
    if (result.steps && result.steps.length > 0) {
      // Look through steps in reverse order (most recent first)
      for (let i = result.steps.length - 1; i >= 0; i--) {
        const step = result.steps[i]
        if (step.toolCalls && step.toolCalls.length > 0) {
          for (const toolCall of step.toolCalls) {
            if (toolCall.toolName === 'synthesizeGuide' && toolCall.result) {
              if (typeof toolCall.result === 'object' && 'guide' in toolCall.result) {
                guide = (toolCall.result as { guide: string }).guide
                if (guide && guide.trim().length > 0) {
                  break
                }
              }
            }
          }
        }
        if (guide) break
      }
    }

    // Fallback to result text if available
    if (!guide && result.text && result.text.trim().length > 0) {
      guide = result.text
    }

    if (!guide || guide.trim().length === 0) {
      throw new Error('Failed to generate brand tone guide: No guide content returned')
    }

    // Parse the guide content into structured data
    const parsedGuide = parseGuideContent(guide, context, qualityLevel)

    // Clean up analysis store
    analysisStore.delete(contextId)

    return parsedGuide
  } catch (error) {
    // Clean up analysis store on error
    analysisStore.delete(contextId)
    throw error
  }
}

/**
 * Parse guide content into structured data
 */
function parseGuideContent(
  guide: string,
  context: BrandToneGuideContext,
  qualityLevel: ExportQualityLevel
): Record<string, unknown> {
  // For now, return the guide as markdown and let the component parse it
  // In a production system, you'd want to parse the markdown into structured data
  // This is a simplified version that returns the guide content

  return {
    qualityLevel,
    guide,
    metadata: {
      brand: context.businessName,
      version: '1.0',
      date: context.dateStr,
      owners: [],
      audiences: [],
    },
    // The guide markdown contains all sections, which can be parsed by the component
  }
}

/**
 * Build system prompt for AI agent
 */
function buildSystemPrompt(): string {
  return `You are an expert brand strategist and communication consultant specializing in creating comprehensive Brand Voice and Tone Guides for businesses. Your guides are used by marketing teams, content creators, and customer-facing teams to ensure consistent brand messaging across all channels.

Your task is to use the available tools to perform deep analysis and generate a complete Brand Voice and Tone Guide following a structured template. The guide must be:
- Practical and actionable
- Consistent with the business's values and positioning
- Suitable for cross-channel use (landing pages, ads, emails, social posts, decks, blog posts, product UI, support replies)
- Evidence-based and grounded in the business context

WORKFLOW:
1. Start with brandVoiceAnalysis tool to analyze core brand voice
2. Use toneMapping tool to map tone to different channels and personas
3. Use phraseBankGeneration tool to generate lexicon and phrase bank
4. Finally, use synthesizeGuide tool to create the complete guide document

IMPORTANT FOR GUIDE STRUCTURE:
- Include all sections from the template:
  0) Metadata (Brand, Version, Date, Owner, Audiences)
  1) Core Brand Voice (One sentence + 3-5 pillars)
  2) Tone Mix (Default ratio + Channel-specific)
  3) Audience & Persona Tuning (Primary, Secondary, Tertiary)
  4) Voice Traits (Do/Don't table)
  5) Lexicon & Phrase Bank (Prefer/Avoid + Signature phrases)
  6) Style & Mechanics (Person, tense, sentence length, etc.)
  7) Tone Shift Scenarios (Situation-based adaptations)
  8) Examples (Before → After transformations)
  9) Microcopy Patterns (UI & Email)
  10) Governance & QA (Approvals, update cadence, quality checks)
  11) Implementation Notes (For Product Pilot)

- Use realistic values based on the business context
- Ensure tone ratios total 100%
- Provide concrete examples
- Make it actionable and practical
- Use clear, concise language
- Include evidence and proof anchors where possible

Generate professional, practical brand tone guide that will be used by teams to create on-brand content.`
}

/**
 * Build brand voice analysis prompt
 */
function buildBrandVoiceAnalysisPrompt(context: BrandToneGuideContext, focus?: string): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData } = context

  return `Analyze the brand voice for: ${businessName}

${businessDescription ? `Business Description: ${businessDescription}\n` : ''}

**Wizard Data:**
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

${focus ? `\n**Focus Areas:** ${focus}\n` : ''}

**INSTRUCTIONS:**
Analyze the brand voice and identify:
1. Core brand voice characteristics (what makes this brand unique)
2. Voice pillars (3-5 key traits that define the brand)
3. Proof anchors (evidence that supports these traits - data, customer quotes, benchmarks, community creds)
4. How the brand should sound to its target audience
5. Key differentiators that should come through in the voice

Base your analysis on the business context provided. Be realistic and practical. Use the business data to inform your analysis.`
}

/**
 * Build tone mapping prompt
 */
function buildToneMappingPrompt(context: BrandToneGuideContext, channels?: string[]): string {
  const { businessName, wizardData, completedModules } = context

  const defaultChannels = [
    'Homepage hero',
    'Pricing page',
    'Docs / Help',
    'Sales email',
    'Social (X/LinkedIn)',
    'Investor deck',
  ]

  const channelsToMap = channels || defaultChannels

  return `Map brand tone to different channels for: ${businessName}

**Business Context:**
- Target Market: ${wizardData.targetMarket}
- Value Proposition: ${wizardData.valueProposition}
- Core Customer Need: ${wizardData.coreCustomerNeedOrDesire}

**Channels to Map:**
${channelsToMap.map((c) => `- ${c}`).join('\n')}

**INSTRUCTIONS:**
For each channel, create a tone mix that allocates 100% across tone traits. Consider:
1. The audience for each channel
2. The purpose of each channel (conversion, education, engagement, etc.)
3. The context (high-stakes vs casual)
4. How tone should shift between channels

Provide:
- Default tone mix (overall brand tone)
- Channel-specific tone mixes with notes explaining the rationale
- Tone traits to consider: Approachable, Confident, Playful, Precise, Empathetic, Evidence-led

Ensure all tone mixes total 100%. Be specific about percentages and provide reasoning for each channel.`
}

/**
 * Build phrase bank prompt
 */
function buildPhraseBankPrompt(context: BrandToneGuideContext, focus?: string): string {
  const { businessName, wizardData, completedModules } = context

  return `Generate lexicon and phrase bank for: ${businessName}

**Business Context:**
- Business/Offering Name: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Value Proposition: ${wizardData.valueProposition}
- Core Customer Need: ${wizardData.coreCustomerNeedOrDesire}

${focus ? `\n**Focus Areas:** ${focus}\n` : ''}

**INSTRUCTIONS:**
Generate a comprehensive phrase bank including:
1. Preferred phrases (words and phrases that align with the brand voice)
2. Avoided phrases (buzzwords, jargon, or phrases that don't fit the brand)
3. Signature phrases (unique phrases that capture the brand essence)
4. Value frames (how to frame value propositions and benefits)

Consider:
- The target audience and their language
- The brand voice and tone
- Industry-specific terminology (use sparingly)
- Action-oriented language
- Concrete, specific phrases over vague claims

Provide practical, actionable phrases that teams can use immediately.`
}

/**
 * Build synthesis prompt
 */
function buildSynthesisPrompt(
  context: BrandToneGuideContext,
  existing: BrandAnalysisResults,
  additionalNotes?: string
): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData, dateStr } = context

  return `Synthesize a complete Brand Voice and Tone Guide for: ${businessName}

**Business Information:**
- Business Name: ${businessName}
${businessDescription ? `- Description: ${businessDescription}\n` : ''}
- Document Date: ${dateStr}

**Wizard Data:**
- Business/Offering Name: ${wizardData.businessOrOfferingName}
- Target Market: ${wizardData.targetMarket}
- Core Customer Need/Desire: ${wizardData.coreCustomerNeedOrDesire}
- Value Proposition: ${wizardData.valueProposition}
- Short-Term Business Goals: ${wizardData.shortTermBusinessGoals}

**Completed Modules:**
${completedModules.length > 0 
  ? completedModules.map((m) => `- ${m.type}: ${JSON.stringify(m.data, null, 2)}`).join('\n')
  : 'No completed modules available'}

**Analysis Results:**
${existing.brandVoiceAnalysis ? `Brand Voice Analysis:\n${existing.brandVoiceAnalysis}\n` : ''}
${existing.toneMapping ? `Tone Mapping:\n${existing.toneMapping}\n` : ''}
${existing.phraseBankGeneration ? `Phrase Bank:\n${existing.phraseBankGeneration}\n` : ''}

${additionalNotes ? `\n**Additional Notes:** ${additionalNotes}\n` : ''}

**INSTRUCTIONS:**
Create a complete Brand Voice and Tone Guide document that includes all sections from the template:

0) Metadata
1) Core Brand Voice (One sentence + 3-5 pillars)
2) Tone Mix (Default ratio + Channel-specific)
3) Audience & Persona Tuning (Primary, Secondary, Tertiary)
4) Voice Traits (Do/Don't table)
5) Lexicon & Phrase Bank (Prefer/Avoid + Signature phrases)
6) Style & Mechanics (Person, tense, sentence length, etc.)
7) Tone Shift Scenarios (Situation-based adaptations)
8) Examples (Before → After transformations)
9) Microcopy Patterns (UI & Email)
10) Governance & QA (Approvals, update cadence, quality checks)
11) Implementation Notes (For Product Pilot)

Use the analysis results to inform each section. Make it practical, actionable, and grounded in the business context. Use realistic values and concrete examples. Ensure tone ratios total 100%. Include specific phrases, examples, and guidelines that teams can use immediately.

Format the guide as structured markdown with clear sections and subsections.`
}

/**
 * Build user prompt for AI agent
 */
function buildUserPrompt(context: BrandToneGuideContext): string {
  const { businessName, businessDescription, wizardData, completedModules, moduleData, dateStr } = context

  return `Generate a comprehensive Brand Voice and Tone Guide for: ${businessName}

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
1. Start by using the brandVoiceAnalysis tool to analyze the brand voice
2. Then use toneMapping tool to map tone to different channels and personas
3. Use phraseBankGeneration tool to generate lexicon and phrase bank
4. Finally, use synthesizeGuide tool to create the complete guide document with all sections

**REQUIREMENTS FOR FINAL GUIDE:**
- Include all sections from the template (0-11)
- Use realistic values based on the business context
- Ensure tone ratios total 100%
- Provide concrete examples and phrases
- Make it practical and actionable
- Use clear, structured markdown formatting
- Include evidence and proof anchors where possible
- Ensure the guide is suitable for cross-channel use

Begin by calling the brandVoiceAnalysis tool to start the analysis process.`
}
