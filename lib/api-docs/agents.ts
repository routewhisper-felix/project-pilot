/**
 * Agent documentation
 */

import type { AgentDocumentation } from './index'
import { getToolsByCategory } from '@/lib/tools'

/**
 * Get documentation for all agents
 */
export function getAgentDocumentation(): AgentDocumentation[] {
  const researchTools = getToolsByCategory('research')
  const validationTools = getToolsByCategory('validation')

  return [
    {
      name: 'Dynamic Product Researcher',
      role: 'researcher',
      description:
        'Researches competitive analysis, target market data, and channel performance',
      capabilities: [
        'Competitive analysis',
        'Target market research',
        'Channel performance analysis',
        'Data synthesis',
      ],
      tools: researchTools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        category: tool.category,
      })),
      promptVersions: ['1.0.0'],
    },
    {
      name: 'Validator Agent',
      role: 'validator',
      description:
        'Checks consistency, validates outputs, and suggests refinements',
      capabilities: [
        'Consistency checking',
        'Gap detection',
        'Quality validation',
        'Refinement suggestions',
      ],
      tools: validationTools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        category: tool.category,
      })),
      promptVersions: ['1.0.0'],
    },
    {
      name: 'Gap Filler Agent',
      role: 'gap-filler',
      description:
        'Fills gaps based on research when user is unsure',
      capabilities: [
        'Information gap identification',
        'Research-based gap filling',
        'Suggestion generation',
      ],
      tools: [
        ...researchTools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          category: tool.category,
        })),
        ...validationTools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          category: tool.category,
        })),
      ],
      promptVersions: ['1.0.0'],
    },
  ]
}

/**
 * Get documentation for a specific agent
 */
export function getAgentDocumentationByRole(
  role: string
): AgentDocumentation | undefined {
  return getAgentDocumentation().find((agent) => agent.role === role)
}

