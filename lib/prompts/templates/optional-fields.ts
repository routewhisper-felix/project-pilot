/**
 * Template for Optional fields (provided by user)
 * 
 * These fields enhance the system's understanding but are not required
 */

export interface OptionalFields {
  competitiveLandscape?: string
  keyChannelsForReachingCustomers?: string
  desiredCustomerPerception?: string
  targetUsers?: string
  pricingAndBuyingProcess?: string
}

export const OPTIONAL_FIELDS_TEMPLATE = {
  competitiveLandscape: {
    description: 'Specific details about key competitors.',
    label: 'Competitive Landscape',
  },
  keyChannelsForReachingCustomers: {
    description: "The user's preferences for marketing channels.",
    label: 'Key Channels for Reaching Customers',
  },
  desiredCustomerPerception: {
    description:
      'The creative vision for how the brand should be perceived by its audience.',
    label: 'Desired Customer Perception',
  },
  targetUsers: {
    description:
      'Who specifically has this problem? Is it just technical founders? Legal professionals? HR managers at startups? The clearer we are, the better your positioning will land.',
    label: 'Target Users',
  },
  pricingAndBuyingProcess: {
    description:
      'How will people buy your product? What general price point are you considering?',
    label: 'Pricing & Buying Process',
  },
} as const

