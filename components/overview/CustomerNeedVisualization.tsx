'use client'

import type { CustomerNeedEnhanced } from '@/lib/overview/types'
import InsightCard from './InsightCard'

interface CustomerNeedVisualizationProps {
  data: CustomerNeedEnhanced
  className?: string
}

export default function CustomerNeedVisualization({
  data,
  className,
}: CustomerNeedVisualizationProps) {
  const { problem, painPoints, opportunity, visualizationType } = data

  if (visualizationType === 'flow') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Customer Need</h2>
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-primary/50 bg-gradient-brand-subtle p-6">
            <h3 className="mb-3 font-heading text-lg font-semibold text-foreground">Problem</h3>
            <p className="text-base text-foreground leading-relaxed">{problem}</p>
          </div>
          {painPoints.length > 0 && (
            <InsightCard title="Pain Points" insights={painPoints} icon="💔" variant="highlight" />
          )}
          {opportunity && (
            <div className="rounded-xl border-2 border-success/50 bg-success/10 p-6">
              <h3 className="mb-2 font-heading text-lg font-semibold text-success">Opportunity</h3>
              <p className="text-base text-foreground leading-relaxed">{opportunity}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  if (visualizationType === 'problem-solution') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Customer Need</h2>
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-3 font-heading text-lg font-semibold text-foreground">Core Problem</h3>
            <p className="text-base text-foreground leading-relaxed">{problem}</p>
          </div>
          {painPoints.length > 0 && (
            <InsightCard title="Pain Points" insights={painPoints} icon="💔" />
          )}
          {opportunity && (
            <div className="rounded-xl border-2 border-success/50 bg-success/10 p-6">
              <h3 className="mb-2 font-heading text-lg font-semibold text-success">Solution Opportunity</h3>
              <p className="text-base text-foreground leading-relaxed">{opportunity}</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Default: list view
  return (
    <div className={className}>
      <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Customer Need</h2>
      <div className="space-y-4">
        <div className="rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
          <p className="text-base text-foreground leading-relaxed">{problem}</p>
        </div>
        {painPoints.length > 0 && (
          <InsightCard title="Pain Points" insights={painPoints} icon="💔" />
        )}
        {opportunity && (
          <InsightCard title="Opportunity" insights={[opportunity]} icon="💡" variant="highlight" />
        )}
      </div>
    </div>
  )
}

