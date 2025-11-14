'use client'

import type { ModuleComponentProps, BusinessSummaryData } from '@/lib/modules/types'
import ModuleBase, { ModuleHeader, ModuleSection } from './ModuleBase'

export default function BusinessSummaryModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: ModuleComponentProps) {
  const data = module.data as BusinessSummaryData | undefined

  return (
    <ModuleBase
      module={module}
      icon="📄"
      title="Business Summary"
      description="Comprehensive overview of your business information"
    >

    <div className="space-y-8">
        <ModuleHeader
          title="Business Summary"
          subtitle="Comprehensive overview of your business information"
          action={
            data?.documentUrl ? (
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
            ) : undefined
          }
        />

      {data?.summary && (
          <ModuleSection title="Summary">
          <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
            {data.summary}
          </p>
          </ModuleSection>
      )}

      {data?.keyPoints && data.keyPoints.length > 0 && (
          <ModuleSection title="Key Points">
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
          </ModuleSection>
      )}

      {data?.nextSteps && data.nextSteps.length > 0 && (
          <ModuleSection title="Next Steps" variant="highlight">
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
          </ModuleSection>
      )}

      {!data?.summary && !data?.keyPoints && !data?.nextSteps && (
          <ModuleSection>
            <p className="text-muted-foreground text-center">No business summary data available yet.</p>
          </ModuleSection>
      )}
    </div>
    </ModuleBase>
  )
}

