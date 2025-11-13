'use client'

import type { BusinessNameEnhanced } from '@/lib/overview/types'

interface BusinessNameVisualizationProps {
  data: BusinessNameEnhanced
  className?: string
}

export default function BusinessNameVisualization({
  data,
  className,
}: BusinessNameVisualizationProps) {
  return (
    <div className={className}>
      <h1 className="mb-2 font-heading text-4xl lg:text-5xl font-bold text-gradient-brand leading-tight">
        {data.title}
      </h1>
      {data.subtitle && (
        <p className="text-xl lg:text-2xl text-muted-foreground leading-relaxed">
          {data.subtitle}
        </p>
      )}
      {data.category && (
        <div className="mt-4">
          <span className="inline-flex items-center rounded-full border border-primary/30 bg-gradient-brand-subtle px-4 py-1.5 text-sm font-medium text-foreground">
            {data.category}
          </span>
        </div>
      )}
    </div>
  )
}

