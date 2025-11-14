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
import type { ExportQualityLevel } from '@/lib/business/export/types'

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
        // Use 'dual' mode to ensure data is synced to database when available
        const storageService = StorageFactory.create('dual')
        storageServiceRef.current = storageService

        // Initialize storage service (migration and consolidation)
        const { initializeStorageService } = await import('@/lib/storage/utils/initialization')
        await initializeStorageService(storageService)
        
        // Get business and ensure it's synced to database
        let businessData = await storageService.getBusiness(businessId)
        
        if (businessData) {
          // Update business to trigger sync to database (if database adapter is available)
          // This ensures the business exists in the database for API routes
          try {
            await storageService.updateBusiness(businessId, {
              name: businessData.name,
              description: businessData.description,
            })
            // Re-fetch to get the synced version
            businessData = await storageService.getBusiness(businessId)
          } catch (syncError) {
            // Database might not be available - that's okay, continue with localStorage
            console.warn('Could not sync business to database:', syncError)
          }
        }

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

  const handleModuleAdd = async (moduleType: ModuleType, qualityLevel?: ExportQualityLevel) => {
    if (!storageServiceRef.current || !businessId) {
      console.error('Cannot add module: storageService or businessId missing')
      return
    }

    try {
      
      // Ensure business exists in database before creating module
      // This is important because the API route needs to access the business from the database
      const currentBusiness = await storageServiceRef.current.getBusiness(businessId)
      if (currentBusiness) {
        // Business exists - ensure it's synced to database if using dual mode
        const storageMode = storageServiceRef.current.getMode()
        if (storageMode === 'localStorage' || storageMode === 'dual') {
          // Try to ensure business is in database by updating it (this will sync if in dual mode)
          try {
            await storageServiceRef.current.updateBusiness(businessId, {
              // Update with current data to trigger sync
              name: currentBusiness.name,
              description: currentBusiness.description,
            })
          } catch (syncError) {
            console.warn('Could not sync business to database (may not be available):', syncError)
          }
        }
      }
      
      // Create module with quality level if provided
      const moduleData: ModuleData = qualityLevel ? { qualityLevel } : {}
      const newModule = await storageServiceRef.current.addModuleToBusiness(businessId, moduleType, moduleData)
      
      // Update modules state and switch to new tab
      setModules((prev) => {
        const updated = [...prev, newModule]
        // Dispatch event after state update to switch to new tab
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('module-added', { detail: { moduleId: newModule.id } }))
        }, 0)
        return updated
      })

      // For brand-tone-guide, trigger generation
      if (moduleType === 'brand-tone-guide' && qualityLevel) {
        // Wait a bit to ensure module is persisted before generating
        // Pass the updated modules array (including the new module) to the generation function
        setTimeout(() => {
          generateBrandToneGuide(newModule.id, qualityLevel, [...modules, newModule]).catch((error) => {
            console.error('Generation error:', error)
          })
        }, 100)
      }
    } catch (err) {
      console.error('Error adding module:', err)
      logger.error('Error adding module', err instanceof Error ? err : new Error(String(err)))
      throw err
    }
  }

  const generateBrandToneGuide = async (moduleId: string, qualityLevel: ExportQualityLevel, modulesToUse?: BusinessModule[]) => {
    if (!businessId || !business) {
      console.error('Cannot generate: businessId or business missing', { businessId, hasBusiness: !!business })
      return
    }

    try {
      
      // Update module status to in-progress
      await handleModuleStatusChange(moduleId, 'in-progress')

      // Use provided modules array or fall back to state (which should include the new module)
      const modulesForRequest = modulesToUse || modules

      // Call generation API with streaming - include business and modules data to avoid server-side storage issues
      const requestBody = {
        businessId,
        moduleId,
        moduleType: 'brand-tone-guide',
        qualityLevel,
        business, // Pass business data from client to avoid server-side storage lookup
        modules: modulesForRequest, // Pass modules array from client to avoid server-side storage lookup
      }
      
      const response = await fetch('/api/modules/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify(requestBody),
      })


      if (!response.ok) {
        // Try to parse error response
        let errorMessage = 'Failed to start generation'
        try {
          const errorData = await response.json()
          console.error('API error response:', errorData)
          errorMessage = errorData.error || errorData.message || errorMessage
        } catch {
          // If not JSON, read as text
          const errorText = await response.text()
          console.error('API error text:', errorText)
          errorMessage = errorText || errorMessage
        }
        throw new Error(errorMessage)
      }

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      // Map step names to short status text
      const getStatusText = (step?: string): string => {
        if (!step) return 'Processing'
        
        const statusMap: Record<string, string> = {
          'initialization': 'Starting',
          'brandVoiceAnalysis': 'Analyzing',
          'toneMapping': 'Mapping',
          'phraseBankGeneration': 'Phrases',
          'synthesizeGuide': 'Writing',
          'complete': 'Done',
        }
        
        return statusMap[step] || 'Processing'
      }

      while (true) {
        const { done, value } = await reader.read()
        
        if (done) {
          break
        }

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            const eventType = line.substring(7).trim()
          } else if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6))
              
              // Update status text based on event
              if (data.step) {
                const statusText = getStatusText(data.step)
                // You could show a toast or update UI here
              }

              // Handle completion
              if (data.type === 'complete') {
                // Update module with generated data if provided in event
                // This handles the case where server update failed (module only in localStorage)
                if (data.data && storageServiceRef.current) {
                  try {
                    await storageServiceRef.current.updateModule(moduleId, {
                      data: data.data,
                      status: 'completed',
                    })
                  } catch (updateError) {
                    console.warn('Failed to update module from completion event:', updateError)
                  }
                }
                
                // Reload modules to get updated data
                if (storageServiceRef.current) {
                  const updatedModules = await storageServiceRef.current.getModules(businessId)
                  setModules(updatedModules)
                }
                return
              }

              // Handle errors
              if (data.type === 'error') {
                const errorMessage = data.message || data.error || 'Generation failed'
                await handleModuleStatusChange(moduleId, 'error')
                logger.error('Generation error', new Error(errorMessage))
                throw new Error(errorMessage)
              }
            } catch (parseError) {
              // Ignore parse errors for non-JSON lines
            }
          }
        }
      }
    } catch (error) {
      logger.error('Error generating brand tone guide', error instanceof Error ? error : new Error(String(error)))
      await handleModuleStatusChange(moduleId, 'error')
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

  const handleModuleDelete = async (moduleId: string) => {
    if (!storageServiceRef.current || !businessId) return

    try {
      await storageServiceRef.current.deleteModule(moduleId)
      
      // Remove module from state
      setModules((prev) => prev.filter((m) => m.id !== moduleId))
      
      // If deleted module was active, switch to overview tab
      // This will be handled by BusinessOverview component via the event
      window.dispatchEvent(new CustomEvent('module-deleted', { detail: { moduleId } }))
      
    } catch (err) {
      console.error('Error deleting module:', err)
      logger.error('Error deleting module', err instanceof Error ? err : new Error(String(err)))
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
            onModuleDelete={handleModuleDelete}
          />
      </div>
    </div>
  )
}

