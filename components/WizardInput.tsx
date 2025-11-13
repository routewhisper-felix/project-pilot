'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import PresetSuggestions from './PresetSuggestions'
import AIResearchButton from './AIResearchButton'
import type { WizardStep } from '@/lib/wizard/types'
import type { MustFields } from '@/lib/wizard/templates'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import { logger } from '@/lib/errors/logger'

interface WizardInputProps {
  field: WizardStep
  value: string
  onChange: (value: string) => void
  context?: Partial<MustFields>
  error?: string
  multiline?: boolean
  placeholder?: string
}

export default function WizardInput({
  field,
  value,
  onChange,
  context,
  error,
  multiline = false,
  placeholder,
}: WizardInputProps) {
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const hasSelectedSuggestionRef = useRef(false)

  // Maximum height for textarea in pixels
  const MAX_TEXTAREA_HEIGHT = 400

  /**
   * Resize textarea to match content height, up to max height
   */
  const resizeTextarea = useCallback(() => {
    if (multiline && textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`
    }
  }, [multiline])

  // Create context without the current field to avoid regenerating when current field changes
  const contextForSuggestions = useMemo(() => {
    if (!context) return {}
    const { [field]: _, ...otherFields } = context
    return otherFields
  }, [context, field])

  // Create a stable context key for comparison (only other fields, not current field)
  const contextKey = useMemo(() => {
    return JSON.stringify(contextForSuggestions)
  }, [contextForSuggestions])

  const fetchSuggestions = useCallback(async () => {
    // Skip if user has already selected a suggestion (to avoid regenerating)
    if (hasSelectedSuggestionRef.current) {
      return
    }

    setIsLoadingSuggestions(true)
    try {
      const response = await fetch('/api/wizard/suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          field,
          context: contextForSuggestions,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to fetch suggestions')
      }

      const data = await response.json()
      
      // Handle both old format (data.suggestions) and new format (data.data.suggestions)
      const suggestions = data.data?.suggestions || data.suggestions || []
      
      if (!suggestions || suggestions.length === 0) {
        logger.warn('No suggestions received from API', undefined, { data, field })
      }
      
      setSuggestions(suggestions)
    } catch (error) {
      logger.error('Error fetching suggestions', error instanceof Error ? error : new Error(String(error)), {
        field,
        contextKey,
      })
      setSuggestions([])
    } finally {
      setIsLoadingSuggestions(false)
    }
  }, [field, contextForSuggestions])

  // Only fetch suggestions when field changes or context from OTHER fields changes
  // Don't fetch when current field value changes (it's excluded from contextForSuggestions)
  useEffect(() => {
    // Reset the selection flag when field or other context changes
    // This allows new suggestions when moving to a new field or when other fields change
    hasSelectedSuggestionRef.current = false
    fetchSuggestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field, contextKey])

  // Resize textarea when value changes (e.g., when loading from saved state)
  // Also resize when field changes to ensure proper sizing for new field
  useEffect(() => {
    if (multiline) {
      // Use setTimeout to ensure DOM is updated before resizing
      const timeoutId = setTimeout(() => {
        resizeTextarea()
      }, 0)
      return () => clearTimeout(timeoutId)
    }
  }, [value, multiline, field, resizeTextarea])

  // Reset selection flag when user manually types (not from suggestion)
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(e.target.value)
    // If user is typing manually, allow suggestions to regenerate on next fetch
    // (when other context changes, not when current field changes)
    hasSelectedSuggestionRef.current = false
    // Auto-resize textarea
    resizeTextarea()
  }

  const handleSuggestionSelect = (suggestion: string) => {
    // Mark that a suggestion was selected to prevent regeneration
    hasSelectedSuggestionRef.current = true
    onChange(suggestion)
    // Keep suggestions visible after selection (don't clear them)
    if (multiline && textareaRef.current) {
      textareaRef.current.focus()
      // Resize after a short delay to ensure content is set
      setTimeout(() => {
        resizeTextarea()
      }, 0)
    } else if (inputRef.current) {
      inputRef.current.focus()
    }
  }


  // Generate contextual hints based on field, value, and context
  const getFieldHint = useMemo(() => {
    if (!isFocused || !value || value.trim().length === 0) {
      return null
    }

    const trimmedValue = value.trim()
    const length = trimmedValue.length
    const fieldTemplate = MUST_FIELDS_TEMPLATE[field]

    // Field-specific hints
    switch (field) {
      case 'businessOrOfferingName':
        if (length < 10) {
          return 'Try including both the name and a brief description of what your business does'
        }
        if (length > 100) {
          return 'Consider making this more concise - aim for a name and one-line description'
        }
        if (!trimmedValue.includes('-') && !trimmedValue.includes(':')) {
          return 'Tip: Consider using a dash or colon to separate the name from the description'
        }
        return null

      case 'targetMarket':
        if (length < 15) {
          return 'Be more specific - include demographics, age range, or specific characteristics'
        }
        if (context?.businessOrOfferingName && !trimmedValue.toLowerCase().includes(context.businessOrOfferingName.toLowerCase().split(' ')[0])) {
          return 'Consider how your target market relates to your business offering'
        }
        return null

      case 'coreCustomerNeedOrDesire':
        if (length < 20) {
          return 'Describe the specific problem or pain point your customers face in more detail'
        }
        if (context?.targetMarket && !trimmedValue.toLowerCase().includes(context.targetMarket.toLowerCase().split(' ')[0])) {
          return 'Make sure the customer need aligns with your target market'
        }
        return null

      case 'valueProposition':
        if (length < 25) {
          return 'Explain what makes your offering unique and valuable compared to alternatives'
        }
        if (context?.coreCustomerNeedOrDesire && !trimmedValue.toLowerCase().includes(context.coreCustomerNeedOrDesire.toLowerCase().split(' ').slice(0, 2).join(' '))) {
          return 'Your value proposition should directly address the customer need you identified'
        }
        return null

      case 'shortTermBusinessGoals':
        if (length < 20) {
          return 'Make your goals more specific - include numbers, timelines, or measurable outcomes'
        }
        if (!trimmedValue.match(/\d+/)) {
          return 'Consider adding specific numbers or metrics to make your goals measurable'
        }
        return null

      default:
        return null
    }
  }, [field, value, isFocused, context])

  const inputClasses = `relative w-full rounded-xl border-2 bg-card/50 px-4 py-3 text-foreground placeholder:text-muted-foreground/50 backdrop-blur-sm transition-all duration-200 ${
    error
      ? 'border-destructive shadow-glow'
      : isFocused
        ? 'border-primary shadow-glow bg-card'
        : 'border-border hover:border-border/80'
  } ${
    multiline
      ? 'resize-none min-h-[120px] max-h-[400px] overflow-y-auto'
      : 'h-12'
  } focus:outline-none focus:ring-0`

  return (
    <div className="flex flex-col gap-6">
      {/* Input Field */}
      <div className="relative flex flex-col gap-2">
        {/* AI Badge */}
        <div className="absolute -top-2 right-4 z-10 rounded-full bg-gradient-brand px-3 py-1 text-xs font-medium text-primary-foreground shadow-glow">
          AI-Powered
        </div>
        
        {multiline ? (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            className={inputClasses}
            rows={4}
          />
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            className={inputClasses}
          />
        )}
        
        {/* Character Count (for textareas) */}
        {multiline && value && (
          <div className="flex justify-end text-xs text-muted-foreground">
            {value.length} characters
          </div>
        )}
        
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

        {/* Smart Field Hint */}
        {getFieldHint && !error && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground animate-fade-in">
            <svg
              className="h-3.5 w-3.5 mt-0.5 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{getFieldHint}</span>
          </div>
        )}
      </div>

      {/* AI Research Button - Show for all fields except first */}
      {field !== 'businessOrOfferingName' && (
        <div className="animate-fade-in">
          <AIResearchButton
            field={field}
            context={context}
            onApply={(recommendation) => {
              onChange(recommendation)
              // Mark as selected to prevent regenerating suggestions
              hasSelectedSuggestionRef.current = true
              // Resize textarea after applying recommendation
              setTimeout(() => {
                resizeTextarea()
              }, 0)
            }}
          />
        </div>
      )}

      {/* Preset Suggestions - Only show for first field */}
      {field === 'businessOrOfferingName' && (isLoadingSuggestions || suggestions.length > 0) && (
        <div className="flex flex-col gap-3 animate-fade-in">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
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
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            <span>AI Suggestions</span>
          </div>
          <PresetSuggestions
            suggestions={suggestions}
            onSelect={handleSuggestionSelect}
            isLoading={isLoadingSuggestions}
          />
        </div>
      )}
    </div>
  )
}
