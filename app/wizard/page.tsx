'use client'

import Link from 'next/link'
import Header from '@/components/Header'
import WizardProgress from '@/components/WizardProgress'
import WizardStep from '@/components/WizardStep'
import DocumentImportModal from '@/components/DocumentImportModal'
import WizardSuccess from '@/components/wizard/WizardSuccess'
import WizardNavigation from '@/components/wizard/WizardNavigation'
import { WIZARD_STEPS } from '@/lib/wizard/types'
import { useWizardPage } from '@/lib/wizard/hooks/use-wizard-page'

export default function WizardPage() {
  const {
    wizardState,
    errors,
    isSubmitting,
    submitSuccess,
    currentBusinessId,
    currentBusiness,
    isImportModalOpen,
    setIsImportModalOpen,
    handleFieldChange,
    handleNext,
    handlePrevious,
    handleSkip,
    handleSubmit,
    handleStartOver,
    handleBackToBusinesses,
    handleDocumentImport,
  } = useWizardPage()

  if (!wizardState) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary" />
          <div className="text-muted-foreground">Loading wizard...</div>
        </div>
      </div>
    )
  }

  const currentStep = wizardState.currentStep
  const currentField = WIZARD_STEPS[currentStep]
  const currentValue = wizardState.data[currentField] || ''

  if (submitSuccess) {
    return (
      <WizardSuccess
        onBackToBusinesses={handleBackToBusinesses}
        onStartOver={handleStartOver}
        showBackButton={!!currentBusinessId}
      />
    )
  }

  // Guard against invalid currentField
  if (!currentField) {
    return (
      <div className="relative flex h-screen flex-col bg-background">
        <Header />
        <div className="relative z-10 flex flex-1 overflow-y-auto">
          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
            <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-6">
              <div className="flex items-center gap-3 text-destructive">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <h3 className="font-semibold">Invalid Wizard Step</h3>
                  <p className="text-sm mt-1">
                    The wizard step ({currentStep}) is out of range. Please refresh the page or return to the businesses page.
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <Link
                  href="/businesses"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-primary bg-gradient-brand px-4 py-2 text-sm font-medium text-primary-foreground transition-all duration-200 hover:scale-105"
                >
                  <svg
                    className="h-4 w-4"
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
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-screen flex-col bg-background">
      <Header />
      <WizardProgress currentStep={currentStep} />
      <div className="relative z-10 flex flex-1 overflow-y-auto">
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
          {/* Breadcrumb and Import Button */}
          <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Link
                href="/businesses"
                className="transition-colors duration-200 hover:text-foreground"
              >
                Businesses
              </Link>
              {currentBusiness && (
                <>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                  <span className="font-medium text-foreground">{currentBusiness.name}</span>
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                  <span className="font-medium text-foreground">Wizard</span>
                </>
              )}
            </div>
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="group flex items-center gap-2 rounded-full border-2 border-border bg-card/50 px-4 py-2 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow"
            >
              <svg
                className="h-4 w-4 transition-transform duration-200 group-hover:scale-110"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <span>Import from Docs</span>
            </button>
          </div>

          {errors.general && (
            <div className="mb-6 animate-slide-in rounded-xl border-2 border-destructive bg-destructive/10 px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{errors.general}</span>
              </div>
            </div>
          )}

          <div id={`wizard-step-${currentField}`} className="mb-12 animate-fade-in">
            <WizardStep
              step={currentField}
              value={currentValue}
              onChange={(value) => handleFieldChange(currentField, value)}
              context={wizardState.data}
              error={errors[currentField]}
            />
          </div>

          {/* Navigation Buttons */}
          <WizardNavigation
            isFirstStep={currentStep === 0}
            isLastStep={currentStep === WIZARD_STEPS.length - 1}
            isSubmitting={isSubmitting}
            showBackButton={!!currentBusinessId}
            onBackToBusinesses={handleBackToBusinesses}
            onPrevious={handlePrevious}
            onNext={handleNext}
            onSkip={handleSkip}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      {/* Document Import Modal */}
      <DocumentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onApply={handleDocumentImport}
        existingData={wizardState?.data}
      />
    </div>
  )
}
