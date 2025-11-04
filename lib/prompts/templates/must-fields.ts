/**
 * Template for Must fields (provided by user)
 * 
 * These fields are required inputs for the system
 */

export interface MustFields {
  businessOrOfferingName: string
  targetMarket: string
  coreCustomerNeedOrDesire: string
  valueProposition: string
  shortTermBusinessGoals: string
}

export const MUST_FIELDS_TEMPLATE = {
  businessOrOfferingName: {
    description: 'The unique identifier for the business, and a one line description',
    label: 'Business or Offering Name',
  },
  targetMarket: {
    description: 'Who the offering is aimed at',
    label: 'Target Market',
  },
  coreCustomerNeedOrDesire: {
    description: 'The specific problem the user's offering solves.',
    label: 'Core Customer Need or Desire',
  },
  valueProposition: {
    description:
      "The user's specific promise of value and how their offering is distinct.",
    label: 'Value Proposition',
  },
  shortTermBusinessGoals: {
    description: "The user's articulated objectives for the business.",
    label: 'Short-Term Business Goals',
  },
} as const

