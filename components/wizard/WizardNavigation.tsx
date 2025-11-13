'use client'

interface WizardNavigationProps {
  isFirstStep: boolean
  isLastStep: boolean
  isSubmitting: boolean
  showBackButton?: boolean
  onBackToBusinesses: () => void
  onPrevious: () => void
  onNext: () => void
  onSkip: () => void
  onSubmit: () => void
}

/**
 * Wizard navigation component
 * 
 * Provides navigation buttons for wizard steps (Previous, Next, Skip, Complete).
 */
export default function WizardNavigation({
  isFirstStep,
  isLastStep,
  isSubmitting,
  showBackButton = true,
  onBackToBusinesses,
  onPrevious,
  onNext,
  onSkip,
  onSubmit,
}: WizardNavigationProps) {
  return (
    <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-4 border-t border-border/50 pt-6 lg:pt-8">
      <div className="flex items-center gap-3">
        {showBackButton && (
          <button
            onClick={onBackToBusinesses}
            className="group rounded-full border-2 border-border bg-card/50 px-4 py-2 text-xs sm:text-sm font-medium text-muted-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:text-foreground hover:bg-card"
          >
            <span className="flex items-center gap-2">
              <svg
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              <span className="hidden sm:inline">Back</span>
            </span>
          </button>
        )}
        {!isFirstStep && (
          <button
            onClick={onPrevious}
            className="group rounded-full border-2 border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow"
          >
            <span className="flex items-center gap-2">
              <svg
                className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Previous
            </span>
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        {!isLastStep && (
          <button
            onClick={onSkip}
            className="group rounded-full border-2 border-border bg-transparent px-4 sm:px-6 py-3 text-sm font-medium text-muted-foreground transition-all duration-200 hover:border-primary hover:text-foreground"
          >
            Skip
          </button>
        )}
        {isLastStep ? (
          <button
            onClick={onSubmit}
            disabled={isSubmitting}
            className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-6 sm:px-8 py-3 font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-glow flex items-center gap-2"
          >
            {isSubmitting && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
            )}
            <span className="relative z-10">
              {isSubmitting ? 'Submitting...' : 'Complete'}
            </span>
          </button>
        ) : (
          <button
            onClick={onNext}
            className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-6 sm:px-8 py-3 font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg"
          >
            <span className="relative z-10 flex items-center gap-2">
              Next
              <svg
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </span>
          </button>
        )}
      </div>
    </div>
  )
}

