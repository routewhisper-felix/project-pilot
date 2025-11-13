'use client'

import { cn } from '@/lib/utils'

interface MetricCardProps {
  label: string
  value: string | number
  icon?: string
  trend?: 'up' | 'down' | 'neutral'
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export default function MetricCard({
  label,
  value,
  icon,
  trend,
  className,
  size = 'md',
}: MetricCardProps) {
  const sizeClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  }

  const valueSizeClasses = {
    sm: 'text-2xl',
    md: 'text-3xl',
    lg: 'text-4xl',
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary hover:shadow-glow',
        sizeClasses[size],
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative z-10">
        {icon && (
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-brand/20 text-xl">
            {icon}
          </div>
        )}
        <p className="mb-2 text-sm font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </p>
        <div className="flex items-baseline gap-2">
          <p className={cn('font-heading font-bold text-foreground', valueSizeClasses[size])}>
            {value}
          </p>
          {trend && (
            <span
              className={cn(
                'text-xs font-semibold',
                trend === 'up' && 'text-success',
                trend === 'down' && 'text-destructive',
                trend === 'neutral' && 'text-muted-foreground'
              )}
            >
              {trend === 'up' && '↑'}
              {trend === 'down' && '↓'}
              {trend === 'neutral' && '→'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

