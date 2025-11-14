'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import type { WizardStep, AIResearchResponse } from '@/lib/wizard/types'
import type { MustFields } from '@/lib/wizard/templates'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { QUALITY_LEVEL_CONFIG, DISABLED_QUALITY_LEVELS } from '@/lib/business/export/types'
import { logger } from '@/lib/errors/logger'

interface AIResearchButtonProps {
  field: WizardStep
  context?: Partial<MustFields>
  onApply: (recommendation: string) => void
}

export default function AIResearchButton({
  field,
  context,
  onApply,
}: AIResearchButtonProps) {
  const [isResearching, setIsResearching] = useState(false)
  const [researchResult, setResearchResult] = useState<AIResearchResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [qualityLevel, setQualityLevel] = useState<ExportQualityLevel>('simple')
  const [isQualityDropdownOpen, setIsQualityDropdownOpen] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Calculate and update dropdown position
  const updateDropdownPosition = useCallback(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setDropdownPosition({
        top: rect.bottom + 8,
        left: rect.right - 256,
        width: 256,
      })
    }
  }, [])

  // Calculate dropdown position when opening and update on scroll/resize
  useEffect(() => {
    if (isQualityDropdownOpen) {
      updateDropdownPosition()
      window.addEventListener('scroll', updateDropdownPosition, true)
      window.addEventListener('resize', updateDropdownPosition)
      return () => {
        window.removeEventListener('scroll', updateDropdownPosition, true)
        window.removeEventListener('resize', updateDropdownPosition)
      }
    } else {
      setDropdownPosition(null)
    }
  }, [isQualityDropdownOpen, updateDropdownPosition])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current &&
        dropdownRef.current &&
        !buttonRef.current.contains(event.target as Node) &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsQualityDropdownOpen(false)
      }
    }

    if (isQualityDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isQualityDropdownOpen])


  const handleApply = () => {
    if (researchResult?.recommendation) {
      onApply(researchResult.recommendation)
      // Reset after applying
      setResearchResult(null)
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-orange-600'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High confidence'
    if (confidence >= 0.6) return 'Medium confidence'
    return 'Low confidence'
  }

  const qualityLevels: ExportQualityLevel[] = ['simple', 'standard', 'detailed', 'expert']
  const qualityConfig = QUALITY_LEVEL_CONFIG[qualityLevel]

  const handleQualitySelect = async (selectedQuality: ExportQualityLevel) => {
    if (DISABLED_QUALITY_LEVELS.includes(selectedQuality)) {
      return
    }
    setQualityLevel(selectedQuality)
    setIsQualityDropdownOpen(false)
    // Start research with selected quality level
    await handleResearchWithQuality(selectedQuality)
  }

  const handleResearchWithQuality = async (selectedQuality: ExportQualityLevel) => {
    setIsResearching(true)
    setError(null)
    setResearchResult(null)

    try {
      const response = await fetch('/api/wizard/research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          field,
          context,
          qualityLevel: selectedQuality,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || 'Failed to perform research')
      }

      const data = await response.json()
      const result: AIResearchResponse = data.data || data

      if (result.error) {
        throw new Error(result.error)
      }

      setResearchResult(result)
    } catch (err) {
      logger.error('Error performing AI research', err instanceof Error ? err : new Error(String(err)), {
        field,
      })
      setError('Failed to perform research. Please try again.')
    } finally {
      setIsResearching(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* AI Research Button with Integrated Dropdown */}
      <div className="relative w-full">
      <button
          ref={buttonRef}
          type="button"
          onClick={() => !isResearching && setIsQualityDropdownOpen(!isQualityDropdownOpen)}
        disabled={isResearching}
          className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-primary bg-gradient-brand px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-[1.02] hover:shadow-glow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-glow"
      >
        {isResearching ? (
          <>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
            <span>Analyzing...</span>
          </>
        ) : (
          <>
            <svg
              className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
            <span>AI Research</span>
              <svg
                className={`h-4 w-4 transition-transform duration-200 ${isQualityDropdownOpen ? 'rotate-180' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
          </>
        )}
      </button>

        {/* Quality Level Dropdown */}
        {isQualityDropdownOpen && !isResearching && dropdownPosition && typeof window !== 'undefined' && createPortal(
          <div
            ref={dropdownRef}
            className="fixed rounded-xl border-2 border-border bg-card/95 backdrop-blur-sm shadow-xl z-[9999] overflow-hidden"
            style={{
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
              width: `${dropdownPosition.width}px`,
            }}
          >
            <div className="p-2">
              {qualityLevels.map((quality) => {
                const config = QUALITY_LEVEL_CONFIG[quality]
                const qualityLabel = quality.charAt(0).toUpperCase() + quality.slice(1)
                const isDisabled = DISABLED_QUALITY_LEVELS.includes(quality)

                return (
                  <button
                    key={quality}
                    type="button"
                    onClick={() => handleQualitySelect(quality)}
                    disabled={isDisabled}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 border-2 ${
                      isDisabled
                        ? 'border-transparent opacity-50 cursor-not-allowed'
                        : quality === qualityLevel
                        ? 'border-primary/50 bg-muted/50'
                        : 'border-transparent hover:border-primary/50 hover:bg-muted/50'
                    }`}
                  >
                    <div className="mb-1">
                      <span className={`font-semibold ${isDisabled ? 'text-muted-foreground' : 'text-foreground'}`}>
                        {qualityLabel}
                      </span>
                    </div>
                    <div className="text-sm">
                      <span className={isDisabled ? 'text-muted-foreground/70' : 'text-muted-foreground'}>
                        {config.description}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive animate-slide-in">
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
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Research Results */}
      {researchResult && (
        <div className="space-y-4 animate-fade-in">
          {/* Recommendation */}
          {researchResult.recommendation && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-foreground">Recommendation</div>
                {researchResult.confidence !== undefined && (
                  <div
                    className={`text-xs font-medium ${getConfidenceColor(
                      researchResult.confidence
                    )}`}
                  >
                    {getConfidenceLabel(researchResult.confidence)} (
                    {Math.round(researchResult.confidence * 100)}%)
                  </div>
                )}
              </div>
              <div className="rounded-xl border-2 border-primary/30 bg-card/50 p-4">
                <p className="text-sm text-foreground leading-relaxed">
                  {researchResult.recommendation}
                </p>
              </div>
              <button
                onClick={handleApply}
                className="w-full rounded-xl border-2 border-primary bg-gradient-brand px-4 py-3 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-[1.02] hover:shadow-glow-lg"
              >
                Apply Recommendation
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

