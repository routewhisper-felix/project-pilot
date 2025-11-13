'use client'

import { useState, useCallback } from 'react'
import type { WizardState } from '@/lib/wizard/types'
import type { WizardStep } from '@/lib/wizard/types'
import {
  initializeWizardState,
  updateWizardField,
  isWizardComplete,
  getWizardData,
  clearWizardState,
} from '@/lib/wizard/state'
import { validateField } from '@/lib/wizard/validation'
import { WIZARD_STEPS } from '@/lib/constants'

/**
 * Hook for managing wizard state
 * 
 * Provides state management and validation for the wizard form.
 * Handles field updates, navigation, and completion checking.
 */
export function useWizard(initialState?: WizardState) {
  const [wizardState, setWizardState] = useState<WizardState>(
    initialState ?? initializeWizardState()
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const updateField = useCallback((field: WizardStep, value: string): void => {
    // Clear error for this field
    setErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      return next
    })

    // Update state
    const updatedState = updateWizardField(field, value, wizardState)
    setWizardState(updatedState)
  }, [wizardState])

  const validateCurrentField = useCallback((): boolean => {
    const currentField = WIZARD_STEPS[wizardState.currentStep]
    const value = wizardState.data[currentField] || ''

    const validation = validateField(currentField, value)
    if (!validation.valid) {
      setErrors((prev) => ({
        ...prev,
        [currentField]: validation.error || 'Invalid input',
      }))
      return false
    }

    return true
  }, [wizardState])

  const goToNextStep = useCallback((): boolean => {
    if (!validateCurrentField()) {
      return false
    }

    const nextStep = Math.min(wizardState.currentStep + 1, WIZARD_STEPS.length - 1)
    setWizardState((prev) => ({
      ...prev,
      currentStep: nextStep,
    }))
    return true
  }, [wizardState, validateCurrentField])

  const goToPreviousStep = useCallback((): void => {
    const prevStep = Math.max(wizardState.currentStep - 1, 0)
    setWizardState((prev) => ({
      ...prev,
      currentStep: prevStep,
    }))
  }, [wizardState.currentStep])

  const validateAllFields = useCallback((): Record<string, string> => {
    const allErrors: Record<string, string> = {}
    for (const field of WIZARD_STEPS) {
      const value = wizardState.data[field] || ''
      const validation = validateField(field, value)
      if (!validation.valid) {
        allErrors[field] = validation.error || 'Invalid input'
      }
    }
    return allErrors
  }, [wizardState.data])

  const reset = useCallback((): void => {
    clearWizardState()
    const state = initializeWizardState()
    setWizardState(state)
    setErrors({})
  }, [])

  const currentStep = wizardState.currentStep
  const currentField = WIZARD_STEPS[currentStep]
  const isLastStep = currentStep === WIZARD_STEPS.length - 1
  const isFirstStep = currentStep === 0
  const completed = isWizardComplete(wizardState)
  const data = getWizardData(wizardState)

  return {
    wizardState,
    currentStep,
    currentField,
    isLastStep,
    isFirstStep,
    completed,
    data,
    errors,
    updateField,
    validateCurrentField,
    goToNextStep,
    goToPreviousStep,
    validateAllFields,
    reset,
    setWizardState,
    setErrors,
  }
}

