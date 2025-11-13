'use client'

import { WIZARD_STEPS } from '@/lib/wizard/types'
import { useEffect, useState } from 'react'

interface WizardProgressProps {
  currentStep: number
  totalSteps?: number
}

export default function WizardProgress({
  currentStep,
  totalSteps = WIZARD_STEPS.length,
}: WizardProgressProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0)

  useEffect(() => {
    const progress = ((currentStep + 1) / totalSteps) * 100
    setAnimatedProgress(progress)
  }, [currentStep, totalSteps])

  const stepLabels = [
    'Business Name',
    'Target Market',
    'Customer Need',
    'Value Proposition',
    'Business Goals',
  ]

  return (
    <div className="relative z-20 w-full bg-gradient-brand-subtle border-b border-border/50 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 lg:py-6">
        {/* Progress Bar */}
        <div className="mb-6 lg:mb-8">
          <div className="mb-3 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-medium text-foreground">
              Step {currentStep + 1} of {totalSteps}
            </span>
            <span className="font-medium text-muted-foreground">
              {Math.round(animatedProgress)}% complete
            </span>
          </div>
          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted/50 shadow-inner">
            <div
              className="h-full bg-gradient-brand transition-all duration-500 ease-out shadow-glow"
              style={{ width: `${animatedProgress}%` }}
            />
          </div>
        </div>

        {/* Step Indicators */}
        <div className="hidden sm:flex items-center justify-between gap-2">
          {WIZARD_STEPS.map((step, index) => {
            const isCompleted = index < currentStep
            const isCurrent = index === currentStep

            return (
              <div key={step} className="flex flex-1 flex-col items-center gap-2">
                {/* Step Circle */}
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                    isCompleted
                      ? 'border-success bg-success text-success-foreground shadow-glow'
                      : isCurrent
                        ? 'border-primary bg-primary text-primary-foreground shadow-glow animate-pulse-slow'
                        : 'border-border bg-muted text-muted-foreground'
                  }`}
                >
                  {isCompleted ? (
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  ) : (
                    <span className="text-sm font-semibold">{index + 1}</span>
                  )}
                </div>

                {/* Step Label */}
                <span
                  className={`text-xs font-medium text-center transition-colors duration-300 ${
                    isCurrent
                      ? 'text-foreground'
                      : isCompleted
                        ? 'text-muted-foreground'
                        : 'text-muted-foreground/50'
                  }`}
                >
                  {stepLabels[index]}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
