'use client'

import Link from 'next/link'
import type { Business } from '@/lib/storage/types'

interface BusinessCardProps {
  business: Business
  onEdit: (business: Business) => void
  onDelete: (business: Business) => void
}

/**
 * Business card component
 * 
 * Displays a single business card with edit and delete actions.
 */
export default function BusinessCard({ business, onEdit, onDelete }: BusinessCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border-2 border-border bg-card/50 p-6 backdrop-blur-sm transition-all duration-200 hover:scale-[1.02] hover:border-primary hover:shadow-glow">
      {/* Delete Button */}
      <button
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          onDelete(business)
        }}
        className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground transition-all duration-200 hover:bg-destructive/10 hover:text-destructive focus:outline-none focus:ring-2 focus:ring-destructive focus:ring-offset-2 opacity-0 group-hover:opacity-100"
        aria-label={`Delete ${business.name}`}
      >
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
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>

      {/* Card Content */}
      <div className="flex flex-col h-full">
        <Link
          href={business.wizardCompleted ? `/businesses/${business.id}` : `/wizard?businessId=${business.id}`}
          className="flex-1 block"
        >
          <div className="mb-4 flex items-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-brand shadow-glow text-2xl">
              🏢
            </div>
          </div>
          <h3 className="mb-2 font-heading text-lg font-semibold text-foreground">
            {business.name}
          </h3>
          {business.description && (
            <p className="mb-4 text-sm text-muted-foreground line-clamp-2">
              {business.description}
            </p>
          )}
          <div className="mb-4 flex items-center gap-2">
            <span
              className={`rounded-full px-2 py-1 text-xs font-medium ${
                business.wizardCompleted
                  ? 'bg-success/20 text-success'
                  : 'bg-warning/20 text-warning'
              }`}
            >
              {business.wizardCompleted ? 'Wizard Complete' : 'Wizard Incomplete'}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Updated {new Date(business.updatedAt).toLocaleDateString()}
            </span>
            <svg
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </div>
        </Link>
        {/* Edit Button */}
        <button
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onEdit(business)
          }}
          className="mt-4 rounded-full border border-border bg-card/50 px-4 py-2 text-xs font-medium text-muted-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:text-foreground hover:bg-card opacity-0 group-hover:opacity-100"
          aria-label={`Edit ${business.name}`}
        >
          Edit
        </button>
      </div>
    </div>
  )
}

