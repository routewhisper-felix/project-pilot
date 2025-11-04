/**
 * Template for Generated outputs (AI output)
 * 
 * These represent the types of content the AI system can generate
 */

export interface GeneratedOutputs {
  businessSummaryDocument?: string
  brandAndToneGuide?: string
  customerPersonas?: string
  corePositioningStatements?: string
  coreMessagingFrameworks?: string
  draftPromotionalMaterials?: string
}

export const GENERATED_OUTPUTS_TEMPLATE = {
  businessSummaryDocument: {
    description:
      'A comprehensive document that synthesizes all collected information.',
    template: 'Business Summary Template',
    label: 'Business Summary Document',
  },
  brandAndToneGuide: {
    description:
      'A document outlining the recommended brand voice and style.',
    template: 'Brand Voice Template',
    label: 'Brand & Tone Guide',
  },
  customerPersonas: {
    description: 'Detailed profiles of the target customer.',
    template: 'Example Persona Doc',
    label: 'Customer Personas',
  },
  corePositioningStatements: {
    description:
      'Internal doc summarizing the value the offering delivers to a specific persona.',
    template: 'Positioning Template',
    label: 'Core Positioning Statements',
  },
  coreMessagingFrameworks: {
    description:
      'Strategic messaging for different contexts and channels.',
    template: 'Messaging Templates',
    label: 'Core Messaging Frameworks',
  },
  draftPromotionalMaterials: {
    description:
      'Content for social media, marketing campaigns, or outreach.',
    label: 'Draft Promotional Materials',
  },
} as const

