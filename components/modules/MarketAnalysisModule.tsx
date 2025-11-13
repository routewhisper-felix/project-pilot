'use client'

import type { BusinessModule } from '@/lib/storage/types'
import type { Business } from '@/lib/storage/types'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

interface MarketAnalysisModuleProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

interface MarketAnalysisData {
  targetMarket?: string
  competitors?: string[]
  marketSize?: string
  trends?: string[]
}

export default function MarketAnalysisModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: MarketAnalysisModuleProps) {
  const data = module.data as MarketAnalysisData | undefined

  if (module.status === 'pending' || module.status === 'in-progress') {
    return (
      <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
              📊
            </div>
          </div>
        </div>
        <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
          Market Analysis {module.status === 'in-progress' ? 'In Progress' : 'Pending'}
        </h3>
        <p className="text-base text-muted-foreground max-w-md mx-auto">
          {module.status === 'in-progress'
            ? 'Analyzing your target market and competitive landscape...'
            : 'This module is pending. Click to start analysis.'}
        </p>
      </div>
    )
  }

  if (module.status === 'error') {
    return (
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
        <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">
          Error Analyzing Market
        </h3>
        <p className="text-sm text-muted-foreground">
          There was an error analyzing your market. Please try again.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2 font-heading text-3xl font-bold text-gradient-brand">
          Market Analysis
        </h2>
        <p className="text-muted-foreground">
          Comprehensive analysis of your target market and competitive landscape
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data?.targetMarket && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Target Market
            </h3>
            <p className="text-base text-foreground leading-relaxed">{data.targetMarket}</p>
          </div>
        )}

        {data?.marketSize && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Market Size
            </h3>
            <p className="text-base text-foreground leading-relaxed">{data.marketSize}</p>
          </div>
        )}

        {data?.competitors && data.competitors.length > 0 && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Competitors
            </h3>
            <ul className="space-y-2">
              {data.competitors.map((competitor, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 text-base text-foreground"
                >
                  <span className="text-primary">•</span>
                  <span>{competitor}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {data?.trends && data.trends.length > 0 && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Market Trends
            </h3>
            <ul className="space-y-2">
              {data.trends.map((trend, index) => (
                <li key={index} className="flex items-center gap-2 text-base text-foreground">
                  <span className="text-primary">•</span>
                  <span>{trend}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!data?.targetMarket && !data?.competitors && !data?.marketSize && !data?.trends && (
        <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
          <p className="text-muted-foreground">No market analysis data available yet.</p>
        </div>
      )}
    </div>
  )
}

