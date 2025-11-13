'use client'

import { useState, useRef, useEffect } from 'react'
import type { MustFields } from '@/lib/wizard/templates'
import type { DocumentExtractionResponse } from '@/lib/wizard/types'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import { logger } from '@/lib/errors/logger'

interface DocumentImportModalProps {
  isOpen: boolean
  onClose: () => void
  onApply: (extractedData: Partial<MustFields>) => void
  existingData?: Partial<MustFields>
}

export default function DocumentImportModal({
  isOpen,
  onClose,
  onApply,
  existingData = {},
}: DocumentImportModalProps) {
  const [documentText, setDocumentText] = useState('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionResult, setExtractionResult] = useState<DocumentExtractionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editableData, setEditableData] = useState<Partial<MustFields>>({})
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setDocumentText('')
      setExtractionResult(null)
      setError(null)
      setEditableData({})
      // Focus textarea after a short delay
      setTimeout(() => {
        textareaRef.current?.focus()
      }, 100)
    }
  }, [isOpen])

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Only accept text files for now
    if (!file.type.startsWith('text/') && !file.name.endsWith('.txt') && !file.name.endsWith('.md')) {
      setError('Please upload a text file (.txt or .md)')
      return
    }

    try {
      const text = await file.text()
      setDocumentText(text)
      setError(null)
    } catch (err) {
      logger.error('Error reading file', err instanceof Error ? err : new Error(String(err)))
      setError('Failed to read file. Please try again.')
    }
  }

  // Extract data from document
  const handleExtract = async () => {
    if (!documentText.trim() || documentText.trim().length < 50) {
      setError('Please provide at least 50 characters of text')
      return
    }

    setIsExtracting(true)
    setError(null)
    setExtractionResult(null)

    try {
      const response = await fetch('/api/wizard/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          document: documentText,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to extract data')
      }

      const data = await response.json()
      const result: DocumentExtractionResponse = data.data || data

      setExtractionResult(result)
      setEditableData(result.extractedData || {})
    } catch (err) {
      logger.error('Error extracting data', err instanceof Error ? err : new Error(String(err)))
      setError('Failed to extract data. Please try again or fill manually.')
    } finally {
      setIsExtracting(false)
    }
  }

  // Handle field edit
  const handleFieldEdit = (field: keyof MustFields, value: string) => {
    setEditableData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  // Apply extracted data
  const handleApply = () => {
    if (Object.keys(editableData).length === 0) {
      setError('No data to apply. Please extract data first.')
      return
    }
    onApply(editableData)
    onClose()
  }

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isExtracting) {
      onClose()
    }
  }

  // Handle keyboard events
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isExtracting) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, isExtracting, onClose])

  if (!isOpen) return null

  const hasExtractedData = extractionResult && Object.keys(editableData).length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="document-import-title"
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-border bg-card/95 backdrop-blur-md p-6 shadow-glow-lg animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        {!isExtracting && (
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            aria-label="Close dialog"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}

        {/* Icon */}
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-brand shadow-glow text-2xl">
          📄
        </div>

        {/* Title */}
        <h2
          id="document-import-title"
          className="mb-2 font-heading text-2xl font-semibold text-foreground"
        >
          Import from Documentation
        </h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Paste your business plan, pitch deck notes, or any business documentation. We'll extract
          the relevant information and pre-fill the wizard for you.
        </p>

        {/* Error Message */}
        {error && (
          <div className="mb-4 animate-slide-in rounded-xl border-2 border-destructive bg-destructive/10 px-4 py-3 backdrop-blur-sm">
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
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Document Input Section */}
        {!hasExtractedData && (
          <div className="space-y-4">
            {/* File Upload */}
            <div>
              <label
                htmlFor="document-file"
                className="mb-2 block text-sm font-medium text-foreground"
              >
                Upload File (optional)
              </label>
              <div className="flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="document-file"
                  type="file"
                  accept=".txt,.md,text/*"
                  onChange={handleFileUpload}
                  disabled={isExtracting}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isExtracting}
                  className="rounded-xl border-2 border-border bg-card/50 px-4 py-2 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Choose File
                </button>
                <span className="text-xs text-muted-foreground">
                  Supports .txt and .md files
                </span>
              </div>
            </div>

            {/* Textarea */}
            <div>
              <label
                htmlFor="document-text"
                className="mb-2 block text-sm font-medium text-foreground"
              >
                Or Paste Your Documentation
              </label>
              <textarea
                ref={textareaRef}
                id="document-text"
                value={documentText}
                onChange={(e) => {
                  setDocumentText(e.target.value)
                  setError(null)
                }}
                disabled={isExtracting}
                placeholder="Paste your business plan, pitch deck notes, or any business documentation here..."
                rows={12}
                className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 resize-none"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>{documentText.length} characters</span>
                <span>Minimum 50 characters required</span>
              </div>
            </div>

            {/* Extract Button */}
            <button
              onClick={handleExtract}
              disabled={isExtracting || !documentText.trim() || documentText.trim().length < 50}
              className="w-full rounded-full border-2 border-primary bg-gradient-brand px-6 py-3 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-glow flex items-center justify-center gap-2"
            >
              {isExtracting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
                  Extracting...
                </>
              ) : (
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
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  Extract Information
                </>
              )}
            </button>
          </div>
        )}

        {/* Extraction Results Section */}
        {hasExtractedData && extractionResult && (
          <div className="space-y-6">
            {/* Summary */}
            {extractionResult.summary && (
              <div className="rounded-xl bg-gradient-brand-subtle border border-primary/20 p-4">
                <p className="text-sm text-foreground">
                  <span className="font-medium">Extracted Summary:</span>{' '}
                  {extractionResult.summary}
                </p>
              </div>
            )}

            {/* Extracted Fields */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-foreground">
                Review and Edit Extracted Information
              </h3>
              <p className="text-sm text-muted-foreground">
                Review the extracted information below. You can edit any field before applying it to
                the wizard.
              </p>

              {Object.entries(MUST_FIELDS_TEMPLATE).map(([field, template]) => {
                const fieldKey = field as keyof MustFields
                const value = editableData[fieldKey] || ''
                const confidence = extractionResult.confidence?.[fieldKey] || 0
                const hasValue = value.trim().length > 0

                return (
                  <div key={field} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`extracted-${field}`}
                        className="text-sm font-medium text-foreground"
                      >
                        {template.label}
                      </label>
                      {hasValue && (
                        <span
                          className={`text-xs font-medium ${
                            confidence > 0.7
                              ? 'text-green-600'
                              : confidence > 0.4
                                ? 'text-yellow-600'
                                : 'text-muted-foreground'
                          }`}
                        >
                          {Math.round(confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                    {hasValue ? (
                      <textarea
                        id={`extracted-${field}`}
                        value={value}
                        onChange={(e) => handleFieldEdit(fieldKey, e.target.value)}
                        rows={field === 'coreCustomerNeedOrDesire' || field === 'valueProposition' || field === 'shortTermBusinessGoals' ? 3 : 2}
                        className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors duration-200 resize-none"
                        placeholder={`Enter ${template.label.toLowerCase()}...`}
                      />
                    ) : (
                      <div className="rounded-xl border-2 border-dashed border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
                        No information extracted for this field
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">{template.description}</p>
                  </div>
                )
              })}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setExtractionResult(null)
                  setEditableData({})
                }}
                disabled={isExtracting}
                className="w-full sm:w-auto rounded-full border-2 border-border bg-card/50 px-6 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Over
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={isExtracting || Object.keys(editableData).length === 0}
                className="w-full sm:w-auto rounded-full border-2 border-primary bg-gradient-brand px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                Apply to Wizard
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
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

