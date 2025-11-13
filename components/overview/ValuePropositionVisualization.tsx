'use client'

import type { ValuePropositionEnhanced } from '@/lib/overview/types'
import InsightCard from './InsightCard'
import MetricCard from './MetricCard'

interface ValuePropositionVisualizationProps {
  data: ValuePropositionEnhanced
  className?: string
}

export default function ValuePropositionVisualization({
  data,
  className,
}: ValuePropositionVisualizationProps) {
  const { differentiators, advantages, metrics, visualizationType } = data

  if (visualizationType === 'comparison' || visualizationType === 'features') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Value Proposition</h2>
        <div className="space-y-4">
          {differentiators.length > 0 && (
            <InsightCard title="Key Differentiators" insights={differentiators} icon="💎" variant="highlight" />
          )}
          {advantages.length > 0 && (
            <InsightCard title="Competitive Advantages" insights={advantages} icon="⭐" />
          )}
          {metrics && metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {metrics.map((metric, index) => (
                <MetricCard
                  key={index}
                  label={metric.label}
                  value={metric.value}
                  size="sm"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (visualizationType === 'metrics' && metrics && metrics.length > 0) {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Value Proposition</h2>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {metrics.map((metric, index) => (
              <MetricCard
                key={index}
                label={metric.label}
                value={metric.value}
                size="sm"
              />
            ))}
          </div>
          {differentiators.length > 0 && (
            <InsightCard title="Differentiators" insights={differentiators.slice(0, 3)} icon="💎" />
          )}
        </div>
      </div>
    )
  }

  // Default: list view
  return (
    <div className={className}>
      <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Value Proposition</h2>
      <div className="space-y-4">
        {differentiators.length > 0 && (
          <InsightCard title="Key Differentiators" insights={differentiators} icon="💎" variant="highlight" />
        )}
        {advantages.length > 0 && (
          <InsightCard title="Competitive Advantages" insights={advantages} icon="⭐" />
        )}
        {metrics && metrics.length > 0 && (
          <div className="grid grid-cols-2 gap-4">
            {metrics.map((metric, index) => (
              <MetricCard
                key={index}
                label={metric.label}
                value={metric.value}
                size="sm"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

