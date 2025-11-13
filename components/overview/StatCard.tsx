'use client'

import { cn } from '@/lib/utils'

interface StatCardProps {
  icon: string
  label: string
  value: string | number
  description?: string
  className?: string
}

export default function StatCard({ icon, label, value, description, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary hover:shadow-glow',
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative z-10">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-brand/20 text-2xl">
            {icon}
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {label}
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-foreground">{value}</p>
          </div>
        </div>
        {description && (
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        )}
      </div>
    </div>
  )
}

