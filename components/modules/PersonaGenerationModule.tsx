'use client'

import type { BusinessModule } from '@/lib/storage/types'
import type { Business } from '@/lib/storage/types'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

interface PersonaGenerationModuleProps {
  module: BusinessModule
  business: Business
  onUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
}

interface Persona {
  name: string
  age?: number
  occupation?: string
  goals?: string[]
  painPoints?: string[]
}

export default function PersonaGenerationModule({
  module,
  business,
  onUpdate,
  onStatusChange,
}: PersonaGenerationModuleProps) {
  const data = module.data as { personas?: Persona[] } | undefined
  const personas = data?.personas || []

  if (module.status === 'pending' || module.status === 'in-progress') {
    return (
      <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
              👤
            </div>
          </div>
        </div>
        <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
          Persona Generation {module.status === 'in-progress' ? 'In Progress' : 'Pending'}
        </h3>
        <p className="text-base text-muted-foreground max-w-md mx-auto">
          {module.status === 'in-progress'
            ? 'Generating customer personas based on your business information...'
            : 'This module is pending. Click to start generation.'}
        </p>
      </div>
    )
  }

  if (module.status === 'error') {
    return (
      <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-8 text-center">
        <h3 className="mb-2 font-heading text-lg font-semibold text-destructive">
          Error Generating Personas
        </h3>
        <p className="text-sm text-muted-foreground">
          There was an error generating customer personas. Please try again.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="mb-2 font-heading text-3xl font-bold text-gradient-brand">
            Customer Personas
          </h2>
          <p className="text-muted-foreground">
            Detailed customer personas based on your business information
          </p>
        </div>
      </div>

      {personas.length === 0 ? (
        <div className="rounded-xl border-2 border-border bg-card/60 p-12 text-center backdrop-blur-sm">
          <p className="text-muted-foreground">No personas have been generated yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {personas.map((persona, index) => (
            <div
              key={index}
              className="group relative overflow-hidden rounded-2xl border-2 border-border bg-card/60 p-8 backdrop-blur-sm transition-all duration-300 hover:border-primary hover:shadow-glow"
            >
              <div className="absolute inset-0 bg-gradient-brand-subtle opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <div className="relative z-10">
                <div className="mb-4 flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-brand shadow-glow text-3xl">
                    👤
                  </div>
                  <div>
                    <h3 className="font-heading text-xl font-bold text-foreground">{persona.name}</h3>
                    {persona.age && persona.occupation && (
                      <p className="text-sm text-muted-foreground">
                        {persona.age} years old • {persona.occupation}
                      </p>
                    )}
                  </div>
                </div>

                {persona.goals && persona.goals.length > 0 && (
                  <div className="mb-4">
                    <h4 className="mb-2 text-sm font-semibold text-foreground uppercase tracking-wide">
                      Goals
                    </h4>
                    <ul className="space-y-1">
                      {persona.goals.map((goal, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="mt-1 text-primary">•</span>
                          <span>{goal}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {persona.painPoints && persona.painPoints.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-foreground uppercase tracking-wide">
                      Pain Points
                    </h4>
                    <ul className="space-y-1">
                      {persona.painPoints.map((painPoint, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <span className="mt-1 text-destructive">•</span>
                          <span>{painPoint}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

