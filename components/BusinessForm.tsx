'use client'

import { useState, useEffect, useRef } from 'react'

interface BusinessFormProps {
  isOpen: boolean
  onClose: () => void
  onSave: (name: string, description: string | null) => void | Promise<void>
  initialName?: string
  initialDescription?: string | null
  isLoading?: boolean
  title?: string
}

export default function BusinessForm({
  isOpen,
  onClose,
  onSave,
  initialName = '',
  initialDescription = null,
  isLoading = false,
  title = 'Create Business',
}: BusinessFormProps) {
  const [name, setName] = useState(initialName)
  const [description, setDescription] = useState(initialDescription || '')
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({})
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Reset form when dialog opens/closes or initial values change
  useEffect(() => {
    if (isOpen) {
      setName(initialName)
      setDescription(initialDescription || '')
      setErrors({})
      // Focus name input on open
      setTimeout(() => {
        nameInputRef.current?.focus()
      }, 100)
    }
  }, [isOpen, initialName, initialDescription])

  // Handle keyboard events
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) {
        onClose()
      } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !isLoading) {
        handleSubmit(event)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, isLoading, onClose])

  const validate = (): boolean => {
    const newErrors: { name?: string; description?: string } = {}

    if (!name.trim()) {
      newErrors.name = 'Business name is required'
    } else if (name.trim().length < 2) {
      newErrors.name = 'Business name must be at least 2 characters'
    } else if (name.trim().length > 100) {
      newErrors.name = 'Business name must be less than 100 characters'
    }

    if (description && description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e?: React.FormEvent | KeyboardEvent) => {
    if (e) {
      e.preventDefault()
    }

    if (!validate()) {
      return
    }

    await onSave(name.trim(), description.trim() || null)
  }

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose()
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="business-form-title"
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl border-2 border-border bg-card/95 backdrop-blur-md p-6 shadow-glow-lg animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        {!isLoading && (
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
          🏢
        </div>

        {/* Title */}
        <h2
          id="business-form-title"
          className="mb-6 font-heading text-2xl font-semibold text-foreground"
        >
          {title}
        </h2>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name Input */}
          <div>
            <label
              htmlFor="business-name"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Business Name <span className="text-destructive">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="business-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (errors.name) {
                  setErrors((prev) => ({ ...prev, name: undefined }))
                }
              }}
              disabled={isLoading}
              className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              placeholder="Enter business name"
              aria-invalid={errors.name ? 'true' : 'false'}
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <p id="name-error" className="mt-2 text-sm text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          {/* Description Input */}
          <div>
            <label
              htmlFor="business-description"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Description <span className="text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="business-description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }))
                }
              }}
              disabled={isLoading}
              rows={4}
              className="w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 resize-none"
              placeholder="Enter business description (optional)"
              aria-invalid={errors.description ? 'true' : 'false'}
              aria-describedby={errors.description ? 'description-error' : undefined}
            />
            {errors.description && (
              <p id="description-error" className="mt-2 text-sm text-destructive">
                {errors.description}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              {description.length}/500 characters
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="w-full sm:w-auto rounded-full border-2 border-border bg-card/50 px-6 py-2.5 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto rounded-full border-2 border-primary bg-gradient-brand px-6 py-2.5 text-sm font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
              )}
              Save Business
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}




