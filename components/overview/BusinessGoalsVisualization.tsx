'use client'

import type { BusinessGoalsEnhanced } from '@/lib/overview/types'
import ProgressBar from './ProgressBar'
import InsightCard from './InsightCard'
import StatCard from './StatCard'

interface BusinessGoalsVisualizationProps {
  data: BusinessGoalsEnhanced
  className?: string
}

export default function BusinessGoalsVisualization({
  data,
  className,
}: BusinessGoalsVisualizationProps) {
  const { goals, visualizationType } = data

  if (visualizationType === 'progress') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Business Goals</h2>
        <div className="space-y-6">
          {goals.map((goal, index) => (
            <div key={index} className="space-y-3">
              <ProgressBar
                label={goal.description}
                progress={goal.progress ?? 0}
                color={goal.progress !== null && goal.progress !== undefined && goal.progress > 50 ? 'success' : 'primary'}
              />
              {goal.metrics && goal.metrics.length > 0 && (
                <div className="ml-4 flex flex-wrap gap-2">
                  {goal.metrics.map((metric, mIndex) => (
                    <span
                      key={mIndex}
                      className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground"
                    >
                      {metric}
                    </span>
                  ))}
                </div>
              )}
              {goal.timeline && (
                <p className="ml-4 text-xs text-muted-foreground">Timeline: {goal.timeline}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (visualizationType === 'dashboard') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Business Goals</h2>
        <div className="grid grid-cols-2 gap-4">
          {goals.map((goal, index) => (
            <div key={index} className="space-y-2">
              <StatCard
                icon="🎯"
                label="Goal"
                value={goal.targetValue ?? 'N/A'}
                description={goal.description}
              />
              {goal.progress !== null && goal.progress !== undefined && (
                <ProgressBar
                  label="Progress"
                  progress={goal.progress}
                  size="sm"
                  showPercentage={false}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (visualizationType === 'timeline') {
    return (
      <div className={className}>
        <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Business Goals</h2>
        <div className="space-y-4">
          {goals.map((goal, index) => (
            <div key={index} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-brand text-sm font-bold text-primary-foreground">
                  {index + 1}
                </div>
                {index < goals.length - 1 && (
                  <div className="mt-2 h-full w-0.5 bg-border" style={{ minHeight: '2rem' }} />
                )}
              </div>
              <div className="flex-1 space-y-2 pb-4">
                <p className="font-medium text-foreground">{goal.description}</p>
                {goal.timeline && (
                  <p className="text-sm text-muted-foreground">Timeline: {goal.timeline}</p>
                )}
                {goal.progress !== undefined && (
                  <ProgressBar
                    label="Progress"
                    progress={goal.progress}
                    size="sm"
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Default: list view
  return (
    <div className={className}>
      <h2 className="mb-4 font-heading text-2xl font-bold text-foreground">Business Goals</h2>
      <div className="space-y-4">
        {goals.map((goal, index) => (
          <div
            key={index}
            className="rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm"
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-brand text-xs font-bold text-primary-foreground">
                {index + 1}
              </span>
              <p className="font-medium text-foreground">{goal.description}</p>
            </div>
            {goal.progress !== null && goal.progress !== undefined && (
              <div className="mt-3">
                <ProgressBar
                  label="Progress"
                  progress={goal.progress}
                  size="sm"
                />
              </div>
            )}
            {goal.metrics && goal.metrics.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {goal.metrics.map((metric, mIndex) => (
                  <span
                    key={mIndex}
                    className="rounded-full border border-border bg-muted/50 px-2 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {metric}
                  </span>
                ))}
              </div>
            )}
            {goal.timeline && (
              <p className="mt-2 text-xs text-muted-foreground">Timeline: {goal.timeline}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

