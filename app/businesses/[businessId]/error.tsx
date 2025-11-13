'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { logger } from '@/lib/errors/logger'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function BusinessOverviewError({ error, reset }: ErrorProps) {
  const router = useRouter()

  useEffect(() => {
    logger.error('Business overview page error boundary caught error', error, {
      digest: error.digest,
      name: error.name,
      message: error.message,
    })
  }, [error])

  return (
    <div className="flex h-screen flex-col items-center justify-center bg-background px-4">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mb-8 flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-destructive/20">
            <svg
              className="h-12 w-12 text-destructive"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        <h1 className="mb-4 font-heading text-4xl font-bold text-gradient-brand">
          Failed to load business overview
        </h1>

        <p className="mb-8 text-lg text-muted-foreground">
          {error instanceof Error && 'message' in error
            ? error.message
            : 'An error occurred while loading the business overview. Please try again.'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={reset}
            className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-6 py-3 font-medium text-primary-foreground shadow-glow transition-all duration-200 hover:scale-105 hover:shadow-glow-lg"
          >
            <span className="relative z-10">Try again</span>
          </button>

          <button
            onClick={() => router.push('/businesses')}
            className="group rounded-full border-2 border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow"
          >
            <span className="flex items-center gap-2">
              Back to Businesses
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
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

