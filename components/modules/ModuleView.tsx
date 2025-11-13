'use client'

import { useState, useEffect, Suspense } from 'react'
import type { BusinessModule } from '@/lib/storage/types'
import type { Business } from '@/lib/storage/types'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'
import { getModuleComponentRegistry, registerDefaultModuleComponents } from '@/lib/modules/components'
import { getModuleDefinition } from '@/lib/modules/types'
import type { ComponentType } from 'react'

// Initialize module component registry on first import
if (typeof window !== 'undefined') {
  registerDefaultModuleComponents()
}

interface ModuleComponentProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

interface ModuleViewProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

function ModuleLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      <p className="text-sm text-muted-foreground">Loading module...</p>
    </div>
  )
}

function ModuleErrorFallback({ error }: { error: Error }) {
  return (
    <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
      <div className="mb-4 flex justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/20">
          <svg
            className="h-8 w-8 text-destructive"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
      </div>
      <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">
        Failed to load module
      </h3>
      <p className="text-sm text-muted-foreground">{error.message}</p>
    </div>
  )
}

function ModuleNotFoundFallback({ moduleType }: { moduleType: string }) {
  const moduleDef = getModuleDefinition(moduleType)

  return (
    <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
      <div className="mb-6 flex justify-center">
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
            {moduleDef?.icon || '📦'}
          </div>
        </div>
      </div>
      <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
        {moduleDef?.name || 'Module'} Not Found
      </h3>
      <p className="mb-6 text-base text-muted-foreground max-w-md mx-auto">
        The component for this module type is not yet implemented. The module data is available,
        but the display component needs to be created.
      </p>
      <div className="rounded-lg border border-border bg-muted/50 p-4 text-left">
        <p className="text-xs font-mono text-muted-foreground">
          Module Type: <span className="font-semibold text-foreground">{moduleType}</span>
        </p>
      </div>
    </div>
  )
}

export default function ModuleView({
  module,
  business,
  onUpdate,
  onStatusChange,
}: ModuleViewProps) {
  const [Component, setComponent] = useState<ComponentType<ModuleComponentProps> | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    const loadComponent = async () => {
      try {
        setIsLoading(true)
        setError(null)

        const registry = getModuleComponentRegistry()
        const componentLoader = registry.get(module.type)

        if (!componentLoader) {
          if (isMounted) {
            setIsLoading(false)
          }
          return
        }

        const moduleComponent = await componentLoader()
        if (isMounted) {
          setComponent(() => moduleComponent.default)
          setIsLoading(false)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Failed to load module component'))
          setIsLoading(false)
        }
      }
    }

    loadComponent()

    return () => {
      isMounted = false
    }
  }, [module.type])

  if (isLoading) {
    return <ModuleLoadingFallback />
  }

  if (error) {
    return <ModuleErrorFallback error={error} />
  }

  if (!Component) {
    return <ModuleNotFoundFallback moduleType={module.type} />
  }

  return (
    <Suspense fallback={<ModuleLoadingFallback />}>
      <Component module={module} business={business} onUpdate={onUpdate} onStatusChange={onStatusChange} />
    </Suspense>
  )
}

