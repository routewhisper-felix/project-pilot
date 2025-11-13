'use client'

import type { BusinessModule } from '@/lib/storage/types'
import type { Business } from '@/lib/storage/types'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

interface BrandToneGuideModuleProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

interface BrandToneData {
  brandValues?: string[]
  tone?: string
  voice?: string
  guidelines?: string
}

export default function BrandToneGuideModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: BrandToneGuideModuleProps) {
  const data = module.data as BrandToneData | undefined

  if (module.status === 'pending' || module.status === 'in-progress') {
    return (
      <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
              🎨
            </div>
          </div>
        </div>
        <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
          Brand & Tone Guide {module.status === 'in-progress' ? 'In Progress' : 'Pending'}
        </h3>
        <p className="text-base text-muted-foreground max-w-md mx-auto">
          {module.status === 'in-progress'
            ? 'Creating your brand and tone guide...'
            : 'This module is pending. Click to start generation.'}
        </p>
      </div>
    )
  }

  if (module.status === 'error') {
    return (
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
        <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">
          Error Creating Brand Guide
        </h3>
        <p className="text-sm text-muted-foreground">
          There was an error creating your brand and tone guide. Please try again.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="mb-2 font-heading text-3xl font-bold text-gradient-brand">
          Brand & Tone Guide
        </h2>
        <p className="text-muted-foreground">
          Comprehensive brand identity and communication guidelines
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data?.brandValues && data.brandValues.length > 0 && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Brand Values
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.brandValues.map((value, index) => (
                <span
                  key={index}
                  className="rounded-full border border-primary/30 bg-gradient-brand-subtle px-4 py-2 text-sm font-medium text-foreground"
                >
                  {value}
                </span>
              ))}
            </div>
          </div>
        )}

        {data?.tone && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">Tone</h3>
            <p className="text-base text-foreground leading-relaxed">{data.tone}</p>
          </div>
        )}

        {data?.voice && (
          <div className="rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">Voice</h3>
            <p className="text-base text-foreground leading-relaxed">{data.voice}</p>
          </div>
        )}

        {data?.guidelines && (
          <div className="lg:col-span-2 rounded-2xl border-2 border-border bg-card/60 p-6 backdrop-blur-sm">
            <h3 className="mb-4 font-heading text-lg font-semibold text-foreground">
              Guidelines
            </h3>
            <p className="text-base text-foreground leading-relaxed whitespace-pre-wrap">
              {data.guidelines}
            </p>
          </div>
        )}
      </div>

      {!data?.brandValues && !data?.tone && !data?.voice && !data?.guidelines && (
        <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
          <p className="text-muted-foreground">No brand and tone guide data available yet.</p>
        </div>
      )}
    </div>
  )
}

