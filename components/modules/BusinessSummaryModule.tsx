'use client'

import type { BusinessModule } from '@/lib/storage/types'
import type { Business } from '@/lib/storage/types'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

interface BusinessSummaryModuleProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

interface BusinessSummaryData {
  summary?: string
  keyPoints?: string[]
  nextSteps?: string[]
  documentUrl?: string
}

export default function BusinessSummaryModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: BusinessSummaryModuleProps) {
  const data = module.data as BusinessSummaryData | undefined

  if (module.status === 'pending' || module.status === 'in-progress') {
    return (
      <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
              📄
            </div>
          </div>
        </div>
        <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
          Business Summary {module.status === 'in-progress' ? 'In Progress' : 'Pending'}
        </h3>
        <p className="text-base text-muted-foreground max-w-md mx-auto">
          {module.status === 'in-progress'
            ? 'Generating your business summary document...'
            : 'This module is pending. Click to start generation.'}
        </p>
      </div>
    )
  }

  if (module.status === 'error') {
    return (
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
        <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">
          Error Generating Summary
        </h3>
        <p className="text-sm text-muted-foreground">
          There was an error generating your business summary. Please try again.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="mb-2 font-heading text-3xl font-bold text-gradient-brand">
            Business Summary
          </h2>
          <p className="text-muted-foreground">
            Comprehensive overview of your business information
          </p>
        </div>
        {data?.documentUrl && (
          <a
            href={data.documentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-full border-2 border-primary bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg"
          >
            <span className="flex items-center gap-2">
              Download PDF
              <svg
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            </span>
          </a>
        )}
      </div>

      {data?.summary && (
        <div className="rounded-2xl border-2 border-border bg-card/60 p-8 backdrop-blur-sm">
          <h3 className="mb-4 font-heading text-xl font-semibold text-foreground">Summary</h3>
          <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
            {data.summary}
          </p>
        </div>
      )}

      {data?.keyPoints && data.keyPoints.length > 0 && (
        <div className="rounded-2xl border-2 border-border bg-card/60 p-8 backdrop-blur-sm">
          <h3 className="mb-4 font-heading text-xl font-semibold text-foreground">Key Points</h3>
          <ul className="space-y-3">
            {data.keyPoints.map((point, index) => (
              <li key={index} className="flex items-start gap-3">
                <div className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-gradient-brand text-sm font-semibold text-primary-foreground">
                  {index + 1}
                </div>
                <p className="flex-1 text-base text-foreground leading-relaxed">{point}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data?.nextSteps && data.nextSteps.length > 0 && (
        <div className="rounded-2xl border-2 border-primary/50 bg-gradient-brand-subtle p-8">
          <h3 className="mb-4 font-heading text-xl font-semibold text-foreground">Next Steps</h3>
          <ul className="space-y-3">
            {data.nextSteps.map((step, index) => (
              <li key={index} className="flex items-start gap-3">
                <svg
                  className="mt-1 h-6 w-6 flex-shrink-0 text-primary"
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
                <p className="flex-1 text-base text-foreground leading-relaxed">{step}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!data?.summary && !data?.keyPoints && !data?.nextSteps && (
        <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
          <p className="text-muted-foreground">No business summary data available yet.</p>
        </div>
      )}
    </div>
  )
}

