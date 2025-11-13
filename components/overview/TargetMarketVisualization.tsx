'use client'

import type { TargetMarketEnhanced } from '@/lib/overview/types'
import InsightCard from './InsightCard'

interface TargetMarketVisualizationProps {
  data: TargetMarketEnhanced
  className?: string
}

export default function TargetMarketVisualization({
  data,
  className,
}: TargetMarketVisualizationProps) {
  const { demographics, characteristics, segments, visualizationType } = data

  if (visualizationType === 'demographics' && demographics && demographics.length > 0) {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Target Market</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {demographics.map((demo, index) => (
              <div
                key={index}
                className="group relative overflow-hidden rounded-xl border-2 border-border bg-card/60 p-4 backdrop-blur-sm transition-all duration-300 hover:border-primary hover:shadow-glow"
              >
                <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="relative z-10">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {demo.label} ({demo.percentage}%)
                  </p>
                </div>
              </div>
            ))}
          </div>
          {segments.length > 0 && (
            <InsightCard title="Market Segments" insights={segments} icon="🎯" />
          )}
        </div>
      </div>
    )
  }

  if (visualizationType === 'segments' && segments.length > 0) {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Target Market</h2>
        <div className="space-y-4">
          <InsightCard title="Market Segments" insights={segments} icon="🎯" />
          {characteristics.length > 0 && (
            <InsightCard title="Key Characteristics" insights={characteristics} icon="✨" variant="muted" />
          )}
        </div>
      </div>
    )
  }

  if (visualizationType === 'metrics') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Target Market</h2>
        <div className="space-y-4">
          {segments.length > 0 && (
            <InsightCard title="Segments" insights={segments.slice(0, 3)} icon="🎯" />
          )}
        </div>
      </div>
    )
  }

  // Default: list view
  return (
    <div className={className}>
      <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Target Market</h2>
      <div className="space-y-4">
        {segments.length > 0 && (
          <InsightCard title="Market Segments" insights={segments} icon="🎯" />
        )}
        {characteristics.length > 0 && (
          <InsightCard title="Key Characteristics" insights={characteristics} icon="✨" variant="muted" />
        )}
      </div>
    </div>
  )
}

