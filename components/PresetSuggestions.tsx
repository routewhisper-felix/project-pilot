'use client'

import { useState } from 'react'

interface PresetSuggestionsProps {
  suggestions: string[]
  onSelect: (suggestion: string) => void
  isLoading?: boolean
}

export default function PresetSuggestions({
  suggestions,
  onSelect,
  isLoading = false,
}: PresetSuggestionsProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-xl bg-muted/50 border border-border/50"
          />
        ))}
      </div>
    )
  }

  if (!suggestions || suggestions.length === 0) {
    return null
  }

  const handleSelect = (suggestion: string, index: number) => {
    setSelectedIndex(index)
    onSelect(suggestion)
    // Reset selection after animation
    setTimeout(() => setSelectedIndex(null), 300)
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {suggestions.map((suggestion, index) => {
        const isSelected = selectedIndex === index
        return (
          <button
            key={index}
            onClick={() => handleSelect(suggestion, index)}
            className={`group relative overflow-hidden rounded-xl border-2 bg-card/50 px-4 py-3 text-left text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-glow ${
              isSelected
                ? 'border-primary bg-gradient-brand-subtle shadow-glow scale-[1.02]'
                : 'border-border hover:border-primary/50'
            }`}
          >
            {/* Background gradient on hover */}
            <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            
            {/* Content */}
            <span className="relative z-10 flex items-center gap-2">
              <svg
                className={`h-4 w-4 transition-transform duration-200 ${
                  isSelected ? 'text-primary rotate-12' : 'text-muted-foreground group-hover:text-primary'
                }`}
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
              {suggestion}
            </span>
          </button>
        )
      })}
    </div>
  )
}
