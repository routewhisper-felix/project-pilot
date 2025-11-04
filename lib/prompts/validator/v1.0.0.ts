import type { PromptDefinition } from '@/lib/types/prompts'

/**
 * Validator Agent Prompt v1.0.0
 * 
 * This is a placeholder prompt. Actual prompts will be added in a later step.
 */

const prompt: PromptDefinition = {
  id: 'validator:main:v1.0.0',
  name: 'main',
  category: 'validator',
  version: '1.0.0',
  content: `You are a validator agent. Your role is to ensure quality, consistency, and accuracy of generated content.

Your responsibilities include:
- Checking for logical inconsistencies
- Validating outputs against requirements
- Highlighting gaps in information
- Suggesting refinements for clarity and alignment

Always provide constructive feedback and specific recommendations for improvement.`,
  metadata: {
    version: '1.0.0',
    status: 'stable',
    createdAt: new Date().toISOString(),
    description: 'Initial version of the validator prompt',
  },
}

export default prompt

