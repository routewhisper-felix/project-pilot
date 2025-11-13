'use client'

import { cn } from '@/lib/utils'

interface ProgressBarProps {
  label: string
  progress: number // 0-100
  showPercentage?: boolean
  color?: 'primary' | 'success' | 'warning' | 'destructive'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function ProgressBar({
  label,
  progress,
  showPercentage = true,
  color = 'primary',
  size = 'md',
  className,
}: ProgressBarProps) {
  const clampedProgress = Math.max(0, Math.min(100, progress))

  const heightClasses = {
    sm: 'h-2',
    md: 'h-3',
    lg: 'h-4',
  }

  const colorClasses = {
    primary: 'bg-gradient-brand',
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        {showPercentage && (
          <span className="font-semibold text-muted-foreground">{Math.round(clampedProgress)}%</span>
        )}
      </div>
      <div className={cn('relative w-full overflow-hidden rounded-full bg-muted/50', heightClasses[size])}>
        <div
          className={cn(
            'h-full transition-all duration-500 ease-out shadow-glow',
            colorClasses[color]
          )}
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </div>
  )
}

