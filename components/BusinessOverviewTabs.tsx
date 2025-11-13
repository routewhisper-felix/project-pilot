'use client'

import { useState } from 'react'
import type { BusinessModule } from '@/lib/storage/types'
import type { ModuleStatus } from '@/lib/modules/types'
import { getModuleDefinition } from '@/lib/modules/types'

interface Tab {
  id: string
  label: string
  icon?: string
  type: 'overview' | 'module'
  module?: BusinessModule
}

interface BusinessOverviewTabsProps {
  tabs: Tab[]
  activeTabId: string
  onTabChange: (tabId: string) => void
  onAddModule?: () => void
}

const statusColors: Record<ModuleStatus, string> = {
  pending: 'bg-warning/20 text-warning border-warning/30',
  'in-progress': 'bg-primary/20 text-primary border-primary/30',
  completed: 'bg-success/20 text-success border-success/30',
  error: 'bg-destructive/20 text-destructive border-destructive/30',
}

const statusIcons: Record<ModuleStatus, string> = {
  pending: '⏳',
  'in-progress': '🔄',
  completed: '✓',
  error: '⚠',
}

export default function BusinessOverviewTabs({
  tabs,
  activeTabId,
  onTabChange,
  onAddModule,
}: BusinessOverviewTabsProps) {
  const getStatusBadge = (module: BusinessModule) => {
    const status = module.status
    const colorClass = statusColors[status] || statusColors.pending
    const icon = statusIcons[status] || statusIcons.pending

    return (
      <span
        className={`ml-2 flex h-5 w-5 items-center justify-center rounded-full border text-xs font-semibold ${colorClass}`}
        title={status}
      >
        {icon}
      </span>
    )
  }

  return (
    <div className="relative mb-8">
      {/* Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        <div className="flex items-center gap-2 min-w-0">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId
            const moduleDef = tab.module ? getModuleDefinition(tab.module.type) : null

            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`group relative flex items-center gap-2 rounded-full border-2 px-4 py-2.5 text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                  isActive
                    ? 'border-primary bg-gradient-brand text-primary-foreground shadow-glow'
                    : 'border-border bg-card/50 text-foreground hover:border-primary/50 hover:bg-card hover:shadow-sm'
                }`}
              >
                {/* Icon */}
                {(tab.icon || moduleDef?.icon) && (
                  <span className="text-base">{tab.icon || moduleDef?.icon}</span>
                )}

                {/* Label */}
                <span>{tab.label}</span>

                {/* Status Badge for modules */}
                {tab.module && getStatusBadge(tab.module)}

                {/* Active indicator */}
                {isActive && (
                  <div className="absolute inset-0 rounded-full bg-gradient-brand opacity-20 blur-md" />
                )}
              </button>
            )
          })}

          {/* Add Module Button */}
          {onAddModule && (
            <button
              onClick={onAddModule}
              className="group flex items-center gap-2 rounded-full border-2 border-dashed border-border bg-card/30 px-4 py-2.5 text-sm font-medium text-muted-foreground transition-all duration-300 hover:border-primary hover:bg-card hover:text-foreground hover:shadow-sm"
            >
              <svg
                className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span className="hidden sm:inline">Add Module</span>
            </button>
          )}
        </div>
      </div>

      {/* Active Tab Indicator Line */}
      <div className="relative h-0.5 w-full bg-border/50">
        <div
          className="absolute top-0 h-full bg-gradient-brand transition-all duration-300 ease-out"
          style={{
            width: `${100 / tabs.length}%`,
            left: `${(tabs.findIndex((t) => t.id === activeTabId) / tabs.length) * 100}%`,
          }}
        />
      </div>
    </div>
  )
}

