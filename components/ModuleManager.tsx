'use client'

import { useState } from 'react'
import type { BusinessModule } from '@/lib/storage/types'
import type { ModuleDefinition, ModuleType } from '@/lib/modules/types'
import { getModuleRegistry } from '@/lib/modules/registry'
import type { ModuleStatus } from '@/lib/modules/types'

interface ModuleManagerProps {
  businessId: string
  existingModules: BusinessModule[]
  onModuleAdd: (moduleType: ModuleType) => Promise<void>
  onModuleClick?: (module: BusinessModule) => void
}

export default function ModuleManager({
  businessId,
  existingModules,
  onModuleAdd,
  onModuleClick,
}: ModuleManagerProps) {
  const [isAdding, setIsAdding] = useState<ModuleType | null>(null)
  const registry = getModuleRegistry()
  const allModules = registry.getAll()

  // Group modules by category
  const modulesByCategory = allModules.reduce(
    (acc, module) => {
      const category = module.category || 'Other'
      if (!acc[category]) {
        acc[category] = []
      }
      acc[category].push(module)
      return acc
    },
    {} as Record<string, ModuleDefinition[]>
  )

  // Check if module exists
  const hasModule = (moduleType: ModuleType): BusinessModule | undefined => {
    return existingModules.find((m) => m.type === moduleType)
  }

  const handleAddModule = async (moduleType: ModuleType) => {
    if (isAdding) return

    setIsAdding(moduleType)
    try {
      await onModuleAdd(moduleType)
    } catch (error) {
      console.error('Failed to add module:', error)
    } finally {
      setIsAdding(null)
    }
  }

  const getStatusBadge = (status: ModuleStatus) => {
    const statusConfig = {
      pending: { color: 'bg-warning/20 text-warning', icon: '⏳', label: 'Pending' },
      'in-progress': { color: 'bg-primary/20 text-primary', icon: '🔄', label: 'In Progress' },
      completed: { color: 'bg-success/20 text-success', icon: '✓', label: 'Completed' },
      error: { color: 'bg-destructive/20 text-destructive', icon: '⚠', label: 'Error' },
    }

    const config = statusConfig[status] || statusConfig.pending

    return (
      <span
        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${config.color} border-current/30`}
      >
        <span>{config.icon}</span>
        <span>{config.label}</span>
      </span>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
        <h2 className="font-heading text-2xl lg:text-3xl font-bold text-gradient-brand whitespace-nowrap">
          Available Modules
        </h2>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent" />
      </div>

      {Object.entries(modulesByCategory).map(([category, modules]) => (
        <div key={category} className="space-y-4">
          <h3 className="font-heading text-lg font-semibold text-foreground">{category}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
            {modules.map((moduleDef) => {
              const existingModule = hasModule(moduleDef.type)
              const isAddingThis = isAdding === moduleDef.type

              return (
                <div
                  key={moduleDef.type}
                  className={`group relative overflow-hidden rounded-2xl border-2 bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 ${
                    existingModule
                      ? 'border-primary/50 hover:border-primary hover:shadow-glow cursor-pointer'
                      : 'border-border hover:border-primary hover:shadow-glow'
                  }`}
                  onClick={() => existingModule && onModuleClick?.(existingModule)}
                >
                  {/* Decorative gradient */}
                  <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  <div className="relative z-10">
                    {/* Icon and Status */}
                    <div className="mb-4 flex items-start justify-between">
                      <div className="relative">
                        <div className="absolute inset-0 rounded-xl bg-gradient-brand opacity-20 blur-lg" />
                        <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-brand shadow-glow text-3xl">
                          {moduleDef.icon || '📦'}
                        </div>
                      </div>
                      {existingModule && getStatusBadge(existingModule.status)}
                    </div>

                    {/* Name */}
                    <h4 className="mb-2 font-heading text-lg font-semibold text-foreground">
                      {moduleDef.name}
                    </h4>

                    {/* Description */}
                    <p className="mb-4 text-sm text-muted-foreground leading-relaxed">
                      {moduleDef.description}
                    </p>

                    {/* Action Button */}
                    {existingModule ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onModuleClick?.(existingModule)
                        }}
                        className="w-full rounded-full border-2 border-primary bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg"
                      >
                        View Module
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleAddModule(moduleDef.type)
                        }}
                        disabled={isAddingThis || !!isAdding}
                        className="w-full rounded-full border-2 border-primary bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                      >
                        {isAddingThis ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
                            Adding...
                          </span>
                        ) : (
                          'Add Module'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

