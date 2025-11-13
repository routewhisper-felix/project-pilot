'use client'

import { useState } from 'react'
import type { WizardStep, AIResearchResponse } from '@/lib/wizard/types'
import type { MustFields } from '@/lib/wizard/templates'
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

  const handleResearch = async () => {
    setIsResearching(true)
    setError(null)
    setResearchResult(null)
    setShowReasoning(false)

    try {
      const response = await fetch('/api/wizard/research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          field,
          context,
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

  return (
    <div className="flex flex-col gap-4">
      {/* Research Button */}
      <button
        onClick={handleResearch}
        disabled={isResearching}
        className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-primary bg-gradient-brand px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-[1.02] hover:shadow-glow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-glow"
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
          </>
        )}
      </button>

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
          {/* Research Findings */}
          {researchResult.researchFindings && (
            <div className="rounded-xl border-2 border-border bg-gradient-brand-subtle p-4">
              <div className="mb-2 text-xs font-medium text-foreground">Research Findings</div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {researchResult.researchFindings}
              </p>
            </div>
          )}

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

