'use client'

import { cn } from '@/lib/utils'

interface InsightCardProps {
  title: string
  insights: string[]
  icon?: string
  variant?: 'default' | 'highlight' | 'muted'
  className?: string
}

export default function InsightCard({
  title,
  insights,
  icon,
  variant = 'default',
  className,
}: InsightCardProps) {
  const variantClasses = {
    default: 'border-border bg-card/60',
    highlight: 'border-primary/50 bg-gradient-brand-subtle',
    muted: 'border-border/50 bg-muted/30',
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border-2 p-6 backdrop-blur-sm transition-all duration-300 hover:shadow-glow',
        variantClasses[variant],
        className
      )}
    >
      <div className="relative z-10">
        <div className="mb-4 flex items-center gap-3">
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-brand/20 text-xl">
              {icon}
            </div>
          )}
          <h3 className="font-heading text-lg font-semibold text-foreground">{title}</h3>
        </div>
        <ul className="space-y-2">
          {insights.map((insight, index) => (
            <li key={index} className="flex items-start gap-2 text-sm text-foreground leading-relaxed">
              <span className="mt-1.5 flex h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
              <span>{insight}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

