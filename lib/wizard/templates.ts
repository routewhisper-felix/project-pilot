/**
 * Wizard field templates and types
 * 
 * Defines the required fields for the business information wizard.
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
    examples: [
      'FitTrack - A mobile app that helps beginners track their daily workouts and nutrition',
      'MealPlan Pro - An AI-powered meal planning service for busy professionals',
      'EcoDelivery - A sustainable food delivery platform using electric vehicles',
      'CodeMentor - An online platform connecting junior developers with experienced mentors',
    ],
  },
  targetMarket: {
    description: 'Who the offering is aimed at',
    label: 'Target Market',
    examples: [
      'Young professionals aged 25-35 who want to improve their fitness but lack time',
      'Small business owners with 5-50 employees who need affordable HR solutions',
      'Parents with children aged 5-12 who want healthy meal options delivered',
      'College students studying computer science who need coding help and career guidance',
    ],
  },
  coreCustomerNeedOrDesire: {
    description: "The specific problem the user's offering solves.",
    label: 'Core Customer Need or Desire',
    examples: [
      'People struggle to maintain consistent workout routines because they lack motivation and personalized guidance',
      'Small businesses waste hours on manual HR tasks and need an affordable, automated solution',
      'Busy parents want to provide healthy meals for their families but don\'t have time to plan and shop',
      'Junior developers need real-world coding experience and mentorship to advance their careers',
    ],
  },
  valueProposition: {
    description:
      "The user's specific promise of value and how their offering is distinct.",
    label: 'Value Proposition',
    examples: [
      'Personalized workout plans with AI-powered progress tracking, making fitness accessible to everyone regardless of experience level',
      'Affordable HR automation that saves small businesses 10+ hours per week at a fraction of enterprise software costs',
      'Healthy, chef-designed meal plans delivered weekly, saving families time while ensuring balanced nutrition',
      'One-on-one mentorship from industry professionals, helping developers land their dream jobs through practical, real-world projects',
    ],
  },
  shortTermBusinessGoals: {
    description: "The user's articulated objectives for the business.",
    label: 'Short-Term Business Goals',
    examples: [
      'Reach 10,000 active users within 6 months and achieve a 4.5+ app store rating',
      'Onboard 100 small businesses in the first quarter and achieve $50k in recurring revenue',
      'Launch in 3 major cities within 6 months and maintain a 90% customer retention rate',
      'Match 500 developers with mentors in the first year and achieve a 80% job placement rate',
    ],
  },
} as const

