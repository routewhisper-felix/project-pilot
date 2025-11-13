'use client'

import { useState } from 'react'
import WizardInput from './WizardInput'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import type { WizardStep as WizardStepType } from '@/lib/wizard/types'
import type { MustFields } from '@/lib/wizard/templates'

interface WizardStepProps {
  step: WizardStepType
  value: string
  onChange: (value: string) => void
  context?: Partial<MustFields>
  error?: string
}

const stepIcons: Record<WizardStepType, string> = {
  businessOrOfferingName: '🚀',
  targetMarket: '🎯',
  coreCustomerNeedOrDesire: '💡',
  valueProposition: '💎',
  shortTermBusinessGoals: '🎯',
}

export default function WizardStep({
  step,
  value,
  onChange,
  context,
  error,
}: WizardStepProps) {
  const fieldTemplate = MUST_FIELDS_TEMPLATE[step]
  
  // Guard against invalid step values
  if (!fieldTemplate) {
    console.error('Invalid wizard step:', step)
    return (
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-6">
        <p className="text-destructive">
          Invalid wizard step. Please refresh the page or return to the businesses page.
        </p>
      </div>
    )
  }
  
  const isMultiline = step === 'targetMarket' ||
                      step === 'coreCustomerNeedOrDesire' || 
                      step === 'valueProposition' || 
                      step === 'shortTermBusinessGoals'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
      {/* Left Panel: Description */}
      <div className="flex items-start">
        <div className="relative w-full rounded-2xl bg-gradient-brand-subtle border border-border/50 p-5 lg:p-6 backdrop-blur-sm">
          {/* Icon */}
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-brand shadow-glow text-2xl">
            {stepIcons[step]}
          </div>
          
          {/* Title */}
          <h3 className="mb-3 font-heading text-xl font-semibold text-foreground">
            {fieldTemplate.label}
          </h3>
          
          {/* Description */}
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">
              {fieldTemplate.description}
            </p>
            
            {/* Additional helpful context based on field */}
            {step === 'businessOrOfferingName' && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                This is the foundation of your business identity. Choose a name that's memorable, reflects your brand, and clearly communicates what you offer. Include a brief one-line description that captures the essence of your business.
              </p>
            )}
            
            {step === 'targetMarket' && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Define your ideal customers with specific details about their demographics, psychographics, and characteristics. The more specific you are, the better you can tailor your offering and messaging to resonate with them.
              </p>
            )}
            
            {step === 'coreCustomerNeedOrDesire' && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Identify the fundamental problem or desire your customers have. This should be the core motivation that drives them to seek a solution. Be specific about the pain points or aspirations they experience.
              </p>
            )}
            
            {step === 'valueProposition' && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Clearly articulate what makes your offering unique and valuable. Explain how you solve the customer's problem better than alternatives, and what specific benefits they'll receive. This is your competitive advantage.
              </p>
            )}
            
            {step === 'shortTermBusinessGoals' && (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Set realistic, measurable objectives for the next 3-12 months. These should be specific, achievable, and aligned with your business strategy. Consider metrics like user growth, revenue targets, market expansion, or product milestones.
              </p>
            )}
          </div>
          
          {/* Tip */}
          <div className="mt-4 rounded-lg bg-primary/10 border border-primary/20 p-3">
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Tip:</span> Be specific and concise. Use our AI suggestions to get started.
            </p>
          </div>
          
          {/* Decorative gradient overlay */}
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-gradient-brand opacity-10 blur-3xl" />
        </div>
      </div>

      {/* Right Panel: Input */}
      <div className="flex items-start">
        <div className="w-full">
          <WizardInput
            field={step}
            value={value}
            onChange={onChange}
            context={context}
            error={error}
            multiline={isMultiline}
            placeholder={`Enter your ${fieldTemplate.label.toLowerCase()}...`}
          />
        </div>
      </div>
    </div>
  )
}
