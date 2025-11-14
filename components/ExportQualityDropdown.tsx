'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { QUALITY_LEVEL_CONFIG, DISABLED_QUALITY_LEVELS } from '@/lib/business/export/types'

interface ExportQualityDropdownProps {
  selectedQuality: ExportQualityLevel
  onQualitySelect: (quality: ExportQualityLevel) => void
  isExporting?: boolean
}

export default function ExportQualityDropdown({
  selectedQuality,
  onQualitySelect,
  isExporting = false,
}: ExportQualityDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Calculate and update dropdown position
  const updateDropdownPosition = useCallback(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      // Use fixed positioning (viewport-relative), so don't add scrollY/scrollX
      setDropdownPosition({
        top: rect.bottom + 8, // 8px = mt-2 equivalent, viewport-relative
        left: rect.right - 256, // 256px = w-64, align to right, viewport-relative
        width: 256, // w-64
      })
    }
  }, [])

  // Calculate dropdown position when opening and update on scroll/resize
  useEffect(() => {
    if (isOpen) {
      updateDropdownPosition()

      // Update position on scroll and resize
      window.addEventListener('scroll', updateDropdownPosition, true)
      window.addEventListener('resize', updateDropdownPosition)

      return () => {
        window.removeEventListener('scroll', updateDropdownPosition, true)
        window.removeEventListener('resize', updateDropdownPosition)
      }
    } else {
      setDropdownPosition(null)
    }
  }, [isOpen, updateDropdownPosition])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current &&
        dropdownRef.current &&
        !buttonRef.current.contains(event.target as Node) &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const qualityLevels: ExportQualityLevel[] = ['simple', 'standard', 'detailed', 'expert']

  const handleQualitySelect = (quality: ExportQualityLevel) => {
    onQualitySelect(quality)
    setIsOpen(false)
  }

  return (
    <>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => !isExporting && setIsOpen(!isOpen)}
          disabled={isExporting}
          className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-8 py-4 text-base font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 whitespace-nowrap"
        >
        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
        <span className="relative z-10 flex items-center gap-3">
          {isExporting ? (
            <>
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              <span>Exporting</span>
            </>
          ) : (
            <>
              <svg
                className="h-5 w-5 transition-transform duration-300 group-hover:translate-y-[-2px]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              <span>Export Summary</span>
              <svg
                className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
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
        </span>
        </button>
      </div>

      {isOpen && !isExporting && dropdownPosition && typeof window !== 'undefined' && createPortal(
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
                  onClick={() => !isDisabled && handleQualitySelect(quality)}
                  disabled={isDisabled}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 border-2 ${
                    isDisabled
                      ? 'border-transparent opacity-50 cursor-not-allowed'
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
    </>
  )
}

