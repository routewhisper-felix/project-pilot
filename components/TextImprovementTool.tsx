'use client'

import { useState } from 'react'
import type { WizardStep } from '@/lib/wizard/types'
import type { MustFields } from '@/lib/wizard/templates'

interface TextImprovementToolProps {
  text: string
  field: WizardStep
  context?: Partial<MustFields>
  onImprove: (improvedText: string) => void
  disabled?: boolean
}

export default function TextImprovementTool({
  text,
  field,
  context,
  onImprove,
  disabled = false,
}: TextImprovementToolProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleImprove = async () => {
    if (!text || text.trim().length === 0) {
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/wizard/improve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          field,
          context,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to improve text')
      }

      const data = await response.json()
      // Handle both old format (data.improvedText) and new format (data.data.improvedText)
      const improvedText = data.data?.improvedText || data.improvedText
      if (improvedText) {
        onImprove(improvedText)
      } else {
        throw new Error('No improved text received')
      }
    } catch {
      setError('Failed to improve text. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleImprove}
        disabled={disabled || isLoading || !text || text.trim().length === 0}
        className="group relative flex items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-border bg-gradient-brand-subtle px-4 py-3 text-sm font-medium text-foreground transition-all duration-200 hover:scale-[1.02] hover:border-primary hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:border-border disabled:hover:shadow-none"
      >
        {/* Background gradient on hover */}
        <div className="absolute inset-0 bg-gradient-brand opacity-0 transition-opacity duration-200 group-hover:opacity-10" />
        
        {/* Content */}
        <span className="relative z-10 flex items-center gap-2">
          {isLoading ? (
            <>
              <svg
                className="h-4 w-4 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Improving...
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
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Improve Text
            </>
          )}
        </span>
      </button>
      {error && (
        <div className="flex items-center gap-2 text-xs text-destructive animate-slide-in">
          <svg
            className="h-3 w-3"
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
    </div>
  )
}
