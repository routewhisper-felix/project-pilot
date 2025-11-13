'use client'

import Header from '@/components/Header'

interface WizardSuccessProps {
  onBackToBusinesses: () => void
  onStartOver: () => void
  showBackButton?: boolean
}

/**
 * Wizard success screen component
 * 
 * Displays a success message after wizard completion with action buttons.
 */
export default function WizardSuccess({
  onBackToBusinesses,
  onStartOver,
  showBackButton = true,
}: WizardSuccessProps) {
  return (
    <div className="relative flex h-screen flex-col bg-background">
      <Header />
      <div className="relative z-10 flex flex-1 items-center justify-center">
        <div className="relative z-10 mx-auto max-w-2xl px-6 text-center animate-fade-in">
          {/* Success Icon with Animation */}
          <div className="mb-8 flex justify-center">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-brand shadow-glow-lg animate-pulse-slow">
              <svg
                className="h-12 w-12 text-primary-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              {/* Ripple Effect */}
              <div className="absolute inset-0 rounded-full bg-gradient-brand opacity-20 animate-ping" />
            </div>
          </div>
          
          {/* Success Message */}
          <h2 className="mb-4 font-heading text-4xl font-bold text-gradient-brand">
            Wizard Complete!
          </h2>
          <p className="mb-10 text-lg text-muted-foreground leading-relaxed">
            Your business information has been saved successfully. You can now use this data to proceed with your business planning.
          </p>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {showBackButton && (
              <button
                onClick={onBackToBusinesses}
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
                  Back to Businesses
                </span>
              </button>
            )}
            <button
              onClick={onStartOver}
              className="group rounded-full border-2 border-border bg-transparent px-6 py-3 text-sm font-medium text-muted-foreground transition-all duration-200 hover:border-primary hover:text-foreground"
            >
              Start Over
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

