'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/Header'
import BusinessOverview from '@/components/BusinessOverview'
import { StorageFactory } from '@/lib/storage/storage.factory'
import type { StorageService } from '@/lib/storage/storage.service'
import type { Business, BusinessModule } from '@/lib/storage/types'
import { getOrCreateDefaultUser } from '@/lib/wizard/state'
import { logger } from '@/lib/errors/logger'
import type { ModuleType, ModuleData, ModuleStatus } from '@/lib/modules/types'

export default function BusinessOverviewPage() {
  const router = useRouter()
  const params = useParams()
  const businessId = params?.businessId as string
  const [business, setBusiness] = useState<Business | null>(null)
  const [modules, setModules] = useState<BusinessModule[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const storageServiceRef = useRef<StorageService | null>(null)

  useEffect(() => {
    const loadBusiness = async () => {
      if (!businessId) {
        setError('Business ID is required')
        setIsLoading(false)
        return
      }

      try {
        const storageService = StorageFactory.create()
        storageServiceRef.current = storageService

        // Initialize storage service (migration and consolidation)
        const { initializeStorageService } = await import('@/lib/storage/utils/initialization')
        await initializeStorageService(storageService)

        // Get business
        const businessData = await storageService.getBusiness(businessId)

        if (!businessData) {
          setError('Business not found')
          setIsLoading(false)
          return
        }

        // If wizard is not completed, redirect to wizard
        if (!businessData.wizardCompleted) {
          router.push(`/wizard?businessId=${businessId}`)
          return
        }

        // Load modules
        const businessModules = await storageService.getModules(businessId)

        setBusiness(businessData)
        setModules(businessModules)
      } catch (err) {
        logger.error('Error loading business', err instanceof Error ? err : new Error(String(err)))
        setError('Failed to load business')
      } finally {
        setIsLoading(false)
      }
    }

    loadBusiness()
  }, [businessId, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="flex flex-col items-center gap-4">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-sm text-muted-foreground">Loading business overview...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !business) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
            <div className="rounded-xl border-2 border-destructive bg-destructive/10 p-6 backdrop-blur-sm">
              <div className="flex items-center gap-3 text-destructive">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="font-medium">{error || 'Business not found'}</p>
              </div>
            </div>
            <button
              onClick={() => router.push('/businesses')}
              className="rounded-full border-2 border-border bg-card/50 px-6 py-3 text-sm font-medium text-foreground backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-card hover:shadow-glow"
            >
              Back to Businesses
            </button>
          </div>
        </div>
      </div>
    )
  }

  const handleModuleAdd = async (moduleType: ModuleType) => {
    if (!storageServiceRef.current || !businessId) return

    try {
      const newModule = await storageServiceRef.current.addModuleToBusiness(businessId, moduleType, {})
      setModules((prev) => [...prev, newModule])
    } catch (err) {
      logger.error('Error adding module', err instanceof Error ? err : new Error(String(err)))
      throw err
    }
  }

  const handleModuleUpdate = async (moduleId: string, data: ModuleData) => {
    if (!storageServiceRef.current) return

    try {
      const updatedModule = await storageServiceRef.current.updateModule(moduleId, { data })
      setModules((prev) => prev.map((m) => (m.id === moduleId ? updatedModule : m)))
    } catch (err) {
      logger.error('Error updating module', err instanceof Error ? err : new Error(String(err)))
      throw err
    }
  }

  const handleModuleStatusChange = async (moduleId: string, status: ModuleStatus) => {
    if (!storageServiceRef.current) return

    try {
      const updatedModule = await storageServiceRef.current.updateModule(moduleId, { status })
      setModules((prev) => prev.map((m) => (m.id === moduleId ? updatedModule : m)))
    } catch (err) {
      logger.error('Error updating module status', err instanceof Error ? err : new Error(String(err)))
      throw err
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
        <BusinessOverview
          business={business}
          modules={modules}
          onModuleAdd={handleModuleAdd}
          onModuleUpdate={handleModuleUpdate}
          onModuleStatusChange={handleModuleStatusChange}
        />
      </div>
    </div>
  )
}

