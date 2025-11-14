/**
 * Business Summary generator
 * 
 * Generates business summary content using AI SDK v6 ToolLoopAgent
 * with multi-step analysis for comprehensive business summaries.
 */

import type { BusinessModule } from '@/lib/storage/types'
import type { MustFields } from '@/lib/wizard/templates'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { generateBusinessSummaryMarkdown } from '@/lib/business/export/markdown-generator'
import { BaseModuleGenerator } from './base'
import type { BusinessSummaryData } from '@/lib/modules/types'

/**
 * Business Summary generator
 */
export class BusinessSummaryGenerator extends BaseModuleGenerator {
  async generate(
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
    this.validateBusinessForGeneration(business, wizardData)

    // Generate markdown summary using existing function
    const markdown = await generateBusinessSummaryMarkdown(
      business,
      wizardData,
      modules,
      moduleData,
      qualityLevel
    )

    // Parse markdown to extract structured data
    const structuredData = this.parseMarkdownToStructuredData(markdown, business.name)

    return structuredData
  }

  /**
   * Parse markdown summary into structured module data
   */
  private parseMarkdownToStructuredData(
    markdown: string,
    businessName: string
  ): BusinessSummaryData {
    // Extract summary (first paragraph or section)
    const summaryMatch = markdown.match(/##\s*1\)\s*Overview:.*?\n\n(.*?)(?=\n##|$)/s)
    const summary = summaryMatch
      ? summaryMatch[1].trim().replace(/\*\*/g, '').substring(0, 500)
      : markdown.substring(0, 500)

    // Extract key points (from various sections)
    const keyPoints: string[] = []
    
    // Look for bullet points throughout the document
    const bulletMatches = markdown.matchAll(/^[-*]\s+(.+)$/gm)
    for (const match of bulletMatches) {
      if (keyPoints.length < 10) {
        keyPoints.push(match[1].trim().replace(/\*\*/g, ''))
      }
    }

    // Extract next steps (from Strategic Focus section)
    const nextSteps: string[] = []
    const nextStepsMatch = markdown.match(/##\s*14\)\s*Strategic Focus.*?\n\n(.*?)(?=\n##|$)/s)
    if (nextStepsMatch) {
      const nextStepsText = nextStepsMatch[1]
      const nextStepsBullets = nextStepsText.matchAll(/^[-*]\s+(.+)$/gm)
      for (const match of nextStepsBullets) {
        if (nextSteps.length < 5) {
          nextSteps.push(match[1].trim().replace(/\*\*/g, ''))
        }
      }
    }

    // If no next steps found, generate from goals
    if (nextSteps.length === 0) {
      nextSteps.push('Review and refine business strategy')
      nextSteps.push('Develop detailed go-to-market plan')
      nextSteps.push('Create implementation roadmap')
    }

    return {
      summary: summary || `Comprehensive business summary for ${businessName}`,
      keyPoints: keyPoints.length > 0 ? keyPoints : ['Business summary generated successfully'],
      nextSteps: nextSteps.length > 0 ? nextSteps : ['Review the generated summary'],
    }
  }
}

