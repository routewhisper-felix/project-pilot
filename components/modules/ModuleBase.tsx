/**
 * Base component for module display
 * 
 * Provides common UI patterns for module components including
 * loading states, error states, and empty states.
 */

import type { BusinessModule } from '@/lib/storage/types'
import type { ModuleStatus } from '@/lib/modules/types'
import { useModuleState } from './hooks/use-module-state'

interface ModuleBaseProps {
  module: BusinessModule
  icon?: string
  title: string
  description?: string
  children: React.ReactNode
}

/**
 * Loading/Pending state component
 */
function LoadingState({
  icon = '📦',
  title,
  description,
  status,
}: {
  icon?: string
  title: string
  description?: string
  status: ModuleStatus
}) {
  return (
    <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
      <div className="mb-6 flex justify-center">
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
            {icon}
          </div>
        </div>
      </div>
      <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
        {title} {status === 'in-progress' ? 'In Progress' : 'Pending'}
      </h3>
      <p className="text-base text-muted-foreground max-w-md mx-auto">
        {status === 'in-progress'
          ? 'Generating content...'
          : description || 'This module is pending. Click to start generation.'}
      </p>
    </div>
  )
}

/**
 * Error state component
 */
function ErrorState({ title, message }: { title: string; message?: string }) {
  return (
    <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
      <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">{title}</h3>
      <p className="text-sm text-muted-foreground">
        {message || 'There was an error generating content. Please try again.'}
      </p>
    </div>
  )
}

/**
 * Empty state component
 */
function EmptyState({ message }: { message?: string }) {
  return (
    <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
      <p className="text-muted-foreground">{message || 'No data available yet.'}</p>
    </div>
  )
}

/**
 * Module base component
 * 
 * Provides common structure and state handling for module components.
 */
export default function ModuleBase({ module, icon, title, description, children }: ModuleBaseProps) {
  const state = useModuleState({ module })

  // Show loading/pending state
  if (state.isPending || state.isInProgress) {
    return <LoadingState icon={icon} title={title} description={description} status={state.status} />
  }

  // Show error state
  if (state.isError) {
    return <ErrorState title={`Error Generating ${title}`} />
  }

  // Show content
  return <>{children}</>
}

/**
 * Module header component
 */
export function ModuleHeader({
  title,
  subtitle,
  action,
  badge,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
  badge?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="mb-2 font-heading text-3xl font-bold text-gradient-brand">{title}</h2>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-4">
        {badge}
        {action}
      </div>
    </div>
  )
}

/**
 * Module section component
 */
export function ModuleSection({
  title,
  children,
  variant = 'default',
}: {
  title?: string
  children: React.ReactNode
  variant?: 'default' | 'highlight'
}) {
  const baseClasses =
    'rounded-2xl border-2 border-border bg-card/60 p-8 backdrop-blur-sm'
  const highlightClasses =
    'rounded-2xl border-2 border-primary/50 bg-gradient-brand-subtle p-8'

  return (
    <div className={variant === 'highlight' ? highlightClasses : baseClasses}>
      {title && (
        <h3 className="mb-4 font-heading text-xl font-semibold text-foreground">{title}</h3>
      )}
      {children}
    </div>
  )
}

// Export utility components
export { LoadingState, ErrorState, EmptyState }

