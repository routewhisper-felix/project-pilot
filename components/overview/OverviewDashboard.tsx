'use client'

import { useState, useEffect } from 'react'
import type { MustFields } from '@/lib/wizard/templates'
import type { CachedEnhancedData, CachedLayout, LayoutSpec } from '@/lib/overview/types'
import LayoutGrid from './LayoutGrid'
import BusinessNameVisualization from './BusinessNameVisualization'
import TargetMarketVisualization from './TargetMarketVisualization'
import CustomerNeedVisualization from './CustomerNeedVisualization'
import ValuePropositionVisualization from './ValuePropositionVisualization'
import BusinessGoalsVisualization from './BusinessGoalsVisualization'
import { getCachedFieldData } from '@/lib/overview/cache'

interface OverviewDashboardProps {
  wizardData: Partial<MustFields>
  enhancedData: CachedEnhancedData | null
  layout: CachedLayout | null
  isLoading?: boolean
}

export default function OverviewDashboard({
  wizardData,
  enhancedData,
  layout,
  isLoading = false,
}: OverviewDashboardProps) {
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    // Small delay to ensure smooth rendering
    const timer = setTimeout(() => setIsInitializing(false), 100)
    return () => clearTimeout(timer)
  }, [layout, enhancedData])

  if (isLoading || !layout || !enhancedData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Generating overview...</p>
        </div>
      </div>
    )
  }

  const layoutSpec = layout.layout

  const renderFieldVisualization = (item: LayoutSpec['items'][0], index: number) => {
    // Map 'businessName' to 'businessOrOfferingName' for consistency
    const fieldName = (item.field === 'businessName' ? 'businessOrOfferingName' : item.field) as keyof MustFields
    const fieldData = getCachedFieldData(fieldName, enhancedData)

    if (!fieldData) {
      return (
        <div className="rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
          <p className="text-sm text-muted-foreground">Loading {item.field}...</p>
        </div>
      )
    }

    // Render based on field type
    switch (fieldName) {
      case 'businessOrOfferingName': {
        const data = fieldData as import('@/lib/overview/types').BusinessNameEnhanced
        return (
          <div className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <BusinessNameVisualization data={data} />
          </div>
        )
      }

      case 'targetMarket': {
        const data = fieldData as import('@/lib/overview/types').TargetMarketEnhanced
        return (
          <div className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <TargetMarketVisualization data={data} />
          </div>
        )
      }

      case 'coreCustomerNeedOrDesire': {
        const data = fieldData as import('@/lib/overview/types').CustomerNeedEnhanced
        return (
          <div className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <CustomerNeedVisualization data={data} />
          </div>
        )
      }

      case 'valueProposition': {
        const data = fieldData as import('@/lib/overview/types').ValuePropositionEnhanced
        return (
          <div className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <ValuePropositionVisualization data={data} />
          </div>
        )
      }

      case 'shortTermBusinessGoals': {
        const data = fieldData as import('@/lib/overview/types').BusinessGoalsEnhanced
        return (
          <div className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <BusinessGoalsVisualization data={data} />
          </div>
        )
      }

      default:
        return (
          <div className="rounded-xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <p className="text-sm text-muted-foreground">Unknown field: {item.field}</p>
          </div>
        )
    }
  }

  return (
    <div className={isInitializing ? 'opacity-0' : 'opacity-100 transition-opacity duration-300'}>
      <LayoutGrid layout={layoutSpec}>{renderFieldVisualization}</LayoutGrid>
    </div>
  )
}

