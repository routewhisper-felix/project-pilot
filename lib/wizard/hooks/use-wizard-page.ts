/**
 * Custom hook for wizard page logic
 * 
 * Manages wizard state, navigation, and business operations.
 */

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { StorageFactory } from '@/lib/storage/storage.factory'
import type { StorageService } from '@/lib/storage/storage.service'
import type { Business } from '@/lib/storage/types'
import type { WizardState, WizardStep as WizardStepType } from '@/lib/wizard/types'
import { WIZARD_STEPS } from '@/lib/wizard/types'
import {
  initializeWizardState,
  updateWizardField,
  isWizardComplete,
  getWizardData,
  clearWizardState,
  getWizardState,
  getOrCreateDefaultUser,
  getOrCreateDefaultBusiness,
  saveWizardDataToBusiness,
  loadWizardStateFromBusiness,
} from '@/lib/wizard/state'
import { validateField } from '@/lib/wizard/validation'
import type { MustFields } from '@/lib/wizard/templates'
import { logger } from '@/lib/errors/logger'

interface UseWizardPageReturn {
  wizardState: WizardState | null
  errors: Record<string, string>
  isSubmitting: boolean
  submitSuccess: boolean
  currentBusinessId: string | null
  currentBusiness: Business | null
  isImportModalOpen: boolean
  setIsImportModalOpen: (open: boolean) => void
  handleFieldChange: (field: WizardStepType, value: string) => Promise<void>
  handleNext: () => Promise<void>
  handlePrevious: () => Promise<void>
  handleSkip: () => void
  handleSubmit: () => Promise<void>
  handleStartOver: () => Promise<void>
  handleBackToBusinesses: () => void
  handleDocumentImport: (extractedData: Partial<MustFields>) => Promise<void>
}

/**
 * Custom hook for wizard page functionality
 */
export function useWizardPage(): UseWizardPageReturn {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [wizardState, setWizardState] = useState<WizardState | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [currentBusinessId, setCurrentBusinessId] = useState<string | null>(null)
  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const storageServiceRef = useRef<StorageService | null>(null)
  const isInitializingRef = useRef(false)

  // Initialize storage service and wizard state
  useEffect(() => {
    const initializeWizard = async () => {
      if (isInitializingRef.current) return
      isInitializingRef.current = true

      try {
        // Create storage service
        const storageService = StorageFactory.create()
        storageServiceRef.current = storageService

        // Initialize storage service (migration and consolidation)
        const { initializeStorageService } = await import('@/lib/storage/utils/initialization')
        await initializeStorageService(storageService)

        // Get or create default user
        const userId = await getOrCreateDefaultUser(storageService)

        // Check URL parameters for business
        const businessIdFromUrl = searchParams.get('businessId')

        // Get or create business (from URL or default)
        let businessId: string
        let business: Business | null = null
        if (businessIdFromUrl) {
          business = await storageService.getBusiness(businessIdFromUrl)
          if (business) {
            businessId = business.id
          } else {
            // Business not found, use default
            businessId = await getOrCreateDefaultBusiness(storageService, userId)
            business = await storageService.getBusiness(businessId)
          }
        } else {
          // No business ID in URL, use default
          businessId = await getOrCreateDefaultBusiness(storageService, userId)
          business = await storageService.getBusiness(businessId)
        }
        setCurrentBusinessId(businessId)
        setCurrentBusiness(business)

        // Try to load wizard state from business
        const businessState = await loadWizardStateFromBusiness(storageService, businessId)
        if (businessState) {
          setWizardState(businessState)
          // Clean up old wizard data format (no longer needed)
          // Migration should have removed it, but ensure it's gone
          if (typeof window !== 'undefined') {
            localStorage.removeItem('projectpilot_wizard_data')
          }
        } else {
          // Check for old wizard state in localStorage
          const oldState = getWizardState()
          if (oldState && oldState.completed && Object.keys(oldState.data).length > 0) {
            // Migrate old state to business
            await saveWizardDataToBusiness(storageService, businessId, oldState.data as MustFields, oldState.completed)
            const migratedState = await loadWizardStateFromBusiness(storageService, businessId)
            if (migratedState) {
              setWizardState(migratedState)
            } else {
              // Initialize new wizard state
              const state = initializeWizardState()
              setWizardState(state)
            }
          } else {
            // Initialize new wizard state
            const state = initializeWizardState()
            setWizardState(state)
          }
        }
      } catch (error) {
        logger.error('Error initializing wizard', error instanceof Error ? error : new Error(String(error)))
        // Fallback to localStorage-only mode
        const state = initializeWizardState()
        setWizardState(state)
      } finally {
        isInitializingRef.current = false
      }
    }

    initializeWizard()
  }, [searchParams])

  // Handle field change
  const handleFieldChange = async (field: WizardStepType, value: string) => {
    if (!wizardState || !storageServiceRef.current || !currentBusinessId) return

    // Clear error for this field
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })

    // Update state
    const updatedState = updateWizardField(field, value, wizardState)
    setWizardState(updatedState)

    // Save to business in storage service
    try {
      await saveWizardDataToBusiness(
        storageServiceRef.current,
        currentBusinessId,
        updatedState.data,
        false
      )
    } catch (error) {
      logger.error('Error saving to business', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
        field,
      })
      // Continue with localStorage fallback
    }
  }

  // Handle next step
  const handleNext = async () => {
    if (!wizardState || !storageServiceRef.current || !currentBusinessId) return

    const currentField = WIZARD_STEPS[wizardState.currentStep]
    const value = wizardState.data[currentField] || ''

    // Validate current field
    const validation = validateField(currentField, value)
    if (!validation.valid) {
      setErrors((prev) => ({
        ...prev,
        [currentField]: validation.error || 'Invalid input',
      }))
      return
    }

    // Move to next step
    const nextStep = Math.min(wizardState.currentStep + 1, WIZARD_STEPS.length - 1)
    const updatedState: WizardState = {
      ...wizardState,
      currentStep: nextStep,
    }
    
    // Save step progress to business
    try {
      await saveWizardDataToBusiness(
        storageServiceRef.current,
        currentBusinessId,
        updatedState.data,
        updatedState.completed
      )
    } catch (error) {
      logger.error('Error saving step progress', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
        step: nextStep,
      })
    }
    
    setWizardState(updatedState)
  }

  // Handle previous step
  const handlePrevious = async () => {
    if (!wizardState || !storageServiceRef.current || !currentBusinessId) return

    const prevStep = Math.max(wizardState.currentStep - 1, 0)
    const updatedState: WizardState = {
      ...wizardState,
      currentStep: prevStep,
    }
    
    // Save step progress to business
    try {
      await saveWizardDataToBusiness(
        storageServiceRef.current,
        currentBusinessId,
        updatedState.data,
        updatedState.completed
      )
    } catch (error) {
      logger.error('Error saving step progress', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
        step: prevStep,
      })
    }
    
    setWizardState(updatedState)
  }

  // Handle skip step
  const handleSkip = () => {
    handleNext()
  }

  // Handle submit
  const handleSubmit = async () => {
    if (!wizardState || !storageServiceRef.current || !currentBusinessId) return

    // Validate all fields
    const allErrors: Record<string, string> = {}
    for (const field of WIZARD_STEPS) {
      const value = wizardState.data[field] || ''
      const validation = validateField(field, value)
      if (!validation.valid) {
        allErrors[field] = validation.error || 'Invalid input'
      }
    }

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors)
      // Scroll to first error
      const firstErrorField = Object.keys(allErrors)[0]
      const element = document.getElementById(`wizard-step-${firstErrorField}`)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }

    // Check if wizard is complete
    if (!isWizardComplete(wizardState)) {
      setErrors({ general: 'Please complete all fields' })
      return
    }

    setIsSubmitting(true)

    try {
      const data = getWizardData(wizardState) as MustFields

      // Save to business in storage service
      await saveWizardDataToBusiness(storageServiceRef.current, currentBusinessId, data, true)

      // Also call API endpoint for validation
      const response = await fetch('/api/wizard/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit wizard data')
      }

      // Mark as completed (already saved to business above)
      const completedState: WizardState = {
        ...wizardState,
        completed: true,
      }
      setWizardState(completedState)
      setSubmitSuccess(true)
      
      // Clean up old wizard data format (no longer needed)
      if (typeof window !== 'undefined') {
        localStorage.removeItem('projectpilot_wizard_data')
      }

      // Navigate to business overview page
      router.push(`/businesses/${currentBusinessId}`)
    } catch (error) {
      logger.error('Error submitting wizard', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
      })
      setErrors({ general: 'Failed to submit wizard data. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle start over
  const handleStartOver = async () => {
    if (!storageServiceRef.current || !currentBusinessId) return

    try {
      // Clear wizard state
      clearWizardState()
      
      // Reset business wizard data
      await saveWizardDataToBusiness(storageServiceRef.current, currentBusinessId, {}, false)
      
      // Reset wizard state
      const state = initializeWizardState()
      setWizardState(state)
      setSubmitSuccess(false)
      setErrors({})
    } catch (error) {
      logger.error('Error starting over', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
      })
      setErrors({ general: 'Failed to start over. Please try again.' })
    }
  }

  // Handle back to businesses
  const handleBackToBusinesses = () => {
    router.push('/businesses')
  }

  // Handle document import
  const handleDocumentImport = async (extractedData: Partial<MustFields>) => {
    if (!wizardState || !storageServiceRef.current || !currentBusinessId) return

    // Merge extracted data with existing data (extracted data takes precedence for non-empty fields)
    const mergedData: Partial<MustFields> = { ...wizardState.data }
    for (const [key, value] of Object.entries(extractedData)) {
      if (value && value.trim().length > 0) {
        mergedData[key as keyof MustFields] = value.trim()
      }
    }

    // Update wizard state
    const updatedState: WizardState = {
      ...wizardState,
      data: mergedData,
    }
    setWizardState(updatedState)

    // Save to business
    try {
      await saveWizardDataToBusiness(
        storageServiceRef.current,
        currentBusinessId,
        mergedData,
        false
      )
    } catch (error) {
      logger.error('Error saving imported data', error instanceof Error ? error : new Error(String(error)), {
        businessId: currentBusinessId,
      })
    }
  }

  return {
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
  }
}

