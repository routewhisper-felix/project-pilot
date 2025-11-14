'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { Business, BusinessModule } from '@/lib/storage/types'
import type { MustFields } from '@/lib/wizard/templates'
import { MUST_FIELDS_TEMPLATE } from '@/lib/wizard/templates'
import { StorageFactory } from '@/lib/storage/storage.factory'
import BusinessOverviewTabs from './BusinessOverviewTabs'
import ModuleView from './modules/ModuleView'
import ModuleManager from './ModuleManager'
import OverviewDashboard from './overview/OverviewDashboard'
import { getModuleDefinition } from '@/lib/modules/types'
import type { ModuleType, ModuleData, ModuleStatus } from '@/lib/modules/types'
import type { CachedEnhancedData, CachedLayout } from '@/lib/overview/types'
import ExportQualityDropdown from './ExportQualityDropdown'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { logger } from '@/lib/errors/logger'

interface BusinessOverviewProps {
  business: Business
  modules: BusinessModule[]
  onModuleAdd?: (moduleType: ModuleType, qualityLevel?: ExportQualityLevel) => Promise<void>
  onModuleUpdate?: (moduleId: string, data: ModuleData) => Promise<void>
  onModuleStatusChange?: (moduleId: string, status: ModuleStatus) => Promise<void>
  onModuleDelete?: (moduleId: string) => Promise<void>
}

const stepIcons: Record<keyof MustFields, string> = {
  businessOrOfferingName: '🚀',
  targetMarket: '🎯',
  coreCustomerNeedOrDesire: '💡',
  valueProposition: '💎',
  shortTermBusinessGoals: '🎯',
}

export default function BusinessOverview({
  business,
  modules,
  onModuleAdd,
  onModuleUpdate,
  onModuleStatusChange,
  onModuleDelete,
}: BusinessOverviewProps) {
  const wizardData = business.wizardData as MustFields | null

  // Create tabs: Overview + module tabs
  const overviewTab = { id: 'overview', label: 'Overview', icon: '📊', type: 'overview' as const }
  const moduleTabs = modules.map((module) => {
    const moduleDef = getModuleDefinition(module.type)
    return {
      id: module.id,
      label: moduleDef?.name || module.type,
      icon: moduleDef?.icon,
      type: 'module' as const,
      module,
    }
  })
  const allTabs = [overviewTab, ...moduleTabs]

  const [activeTabId, setActiveTabId] = useState<string>(overviewTab.id)

  // Store previous modules count to detect new additions
  const prevModulesCountRef = useRef(modules.length)

  // Listen for module added events to switch to new tab
  useEffect(() => {
    const handleModuleAdded = (event: CustomEvent<{ moduleId: string }>) => {
      // Wait a bit for modules prop to update
      setTimeout(() => {
        setActiveTabId(event.detail.moduleId)
      }, 150)
    }

    window.addEventListener('module-added', handleModuleAdded as EventListener)
    return () => {
      window.removeEventListener('module-added', handleModuleAdded as EventListener)
    }
  }, [])

  // Update active tab when modules change (new module added or deleted)
  useEffect(() => {
    // Detect when a new module is added
    if (modules.length > prevModulesCountRef.current) {
      const latestModule = modules[modules.length - 1]
      
      // Switch to the new module tab
      if (latestModule.type === 'brand-tone-guide') {
        setActiveTabId(latestModule.id)
      }
      prevModulesCountRef.current = modules.length
    } else if (modules.length < prevModulesCountRef.current) {
      // Module was deleted - switch to overview if active tab was deleted
      if (!allTabs.find(tab => tab.id === activeTabId)) {
        setActiveTabId(overviewTab.id)
      }
      prevModulesCountRef.current = modules.length
    }
  }, [modules, allTabs, activeTabId])

  // Listen for module deleted events
  useEffect(() => {
    const handleModuleDeleted = (event: CustomEvent<{ moduleId: string }>) => {
      // Switch to overview if deleted module was active
      if (activeTabId === event.detail.moduleId) {
        setActiveTabId(overviewTab.id)
      }
    }

    window.addEventListener('module-deleted', handleModuleDeleted as EventListener)
    return () => {
      window.removeEventListener('module-deleted', handleModuleDeleted as EventListener)
    }
  }, [activeTabId])

  const [showModuleManager, setShowModuleManager] = useState(false)
  const [enhancedData, setEnhancedData] = useState<CachedEnhancedData | null>(
    (business.overviewEnhancedData as CachedEnhancedData) || null
  )
  const [layout, setLayout] = useState<CachedLayout | null>(
    (business.overviewLayout as CachedLayout) || null
  )
  const [isEnhancing, setIsEnhancing] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState<string>('')
  const [exportQualityLevel, setExportQualityLevel] = useState<ExportQualityLevel>('simple')

  const activeTab = allTabs.find((tab) => tab.id === activeTabId) || overviewTab
  const activeModule = activeTab.type === 'module' ? activeTab.module : null

  // Load enhanced data on mount or when wizard data changes
  useEffect(() => {
    const loadEnhancedData = async () => {
      // Ensure wizardData is valid and has content
      if (!wizardData || typeof wizardData !== 'object') return
      
      const wizardDataKeys = Object.keys(wizardData)
      if (wizardDataKeys.length === 0) return
      
      // Check if at least one field has a non-empty value
      const hasValidData = wizardDataKeys.some(
        (key) => wizardData[key as keyof MustFields] && String(wizardData[key as keyof MustFields]).trim().length > 0
      )
      if (!hasValidData) return

      // Check if we already have valid cached enhanced data
      // First, try to load the latest business data from storage to get any saved enhanced data
      let currentEnhancedData = enhancedData
      let currentLayout = layout
      
      try {
        const storageService = StorageFactory.create()
        const latestBusiness = await storageService.getBusiness(business.id)
        if (latestBusiness) {
          // Use the latest enhanced data from storage if available
          if (latestBusiness.overviewEnhancedData) {
            currentEnhancedData = latestBusiness.overviewEnhancedData as CachedEnhancedData
            setEnhancedData(currentEnhancedData)
          }
          if (latestBusiness.overviewLayout) {
            currentLayout = latestBusiness.overviewLayout as CachedLayout
            setLayout(currentLayout)
          }
        }
      } catch (error) {
        console.warn('Could not load business from storage for cache check:', error)
      }
      
      const { getFieldsNeedingRegeneration } = await import('@/lib/overview/cache')
      const { needsLayoutRegeneration } = await import('@/lib/overview/layout-cache')
      
      const fieldsNeedingRegen = getFieldsNeedingRegeneration(wizardData, currentEnhancedData)
      const needsLayout = needsLayoutRegeneration(wizardData, currentLayout)
      
      // If we have valid cached data for all fields and layout, skip API call
      if (fieldsNeedingRegen.length === 0 && !needsLayout && currentEnhancedData && currentLayout) {
        return
      }
      

      setIsEnhancing(true)
      try {
        // Ensure wizardData is properly serialized (remove any non-serializable data)
        const serializableWizardData: Partial<MustFields> = {}
        for (const key of wizardDataKeys) {
          const value = wizardData[key as keyof MustFields]
          if (value && typeof value === 'string' && value.trim().length > 0) {
            serializableWizardData[key as keyof MustFields] = value.trim()
          }
        }

        if (Object.keys(serializableWizardData).length === 0) {
          console.warn('No valid wizard data to enhance')
          return
        }

        const response = await fetch('/api/overview/enhance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            businessId: business.id,
            wizardData: serializableWizardData,
            // Include business data in case it's not in server-side storage
            business: business,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          console.error('Enhancement API error:', {
            status: response.status,
            statusText: response.statusText,
            error: errorData,
            businessId: business.id,
            wizardDataKeys: wizardData ? Object.keys(wizardData) : [],
          })
          throw new Error(errorData.error || 'Failed to enhance overview data')
        }

        const result = await response.json()
        if (result.success) {
          setEnhancedData(result.data.enhancedData)
          setLayout(result.data.layout)
          
          // Always save enhanced data to localStorage (whether server or client storage)
          // This ensures the data persists for future visits
          try {
            const storageService = StorageFactory.create()
            
            // Update business in localStorage with enhanced data
            await storageService.updateBusiness(business.id, {
              overviewEnhancedData: result.data.enhancedData,
              overviewLayout: result.data.layout,
            })
            
          } catch (error) {
            // If update fails, log but continue - data is in state
            console.warn('Could not save enhanced data to localStorage:', error)
          }
        } else {
          console.error('Enhancement API returned unsuccessful result:', result)
        }
      } catch (error) {
        console.error('Error loading enhanced data:', error)
      } finally {
        setIsEnhancing(false)
      }
    }

    loadEnhancedData()
    // Only re-run if wizard data actually changes (not on every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business.id, JSON.stringify(business.wizardData)])

  const handleModuleAdd = async (moduleType: ModuleType, qualityLevel?: ExportQualityLevel) => {
    if (onModuleAdd) {
      await onModuleAdd(moduleType, qualityLevel)
      // For brand-tone-guide, generation will be triggered automatically
      // No need to refresh immediately - the module will update via streaming
      if (moduleType !== 'brand-tone-guide') {
        window.location.reload()
      }
    }
  }

  const handleAddBrandToneGuide = async (qualityLevel: ExportQualityLevel) => {
    if (!onModuleAdd) {
      console.error('onModuleAdd not provided')
      return
    }

    try {
      // Create module with quality level
      await onModuleAdd('brand-tone-guide', qualityLevel)
      // Module generation will be triggered automatically by the page component
      // The module status will update via streaming
    } catch (error) {
      console.error('Error adding brand tone guide:', error)
      logger.error('Error adding brand tone guide', error instanceof Error ? error : new Error(String(error)))
      throw error
    }
  }

  const handleAddModuleClick = () => {
    setShowModuleManager(!showModuleManager)
  }


  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A'
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const handleExportSummary = async () => {
    setIsExporting(true)
    setExportStatus('Starting...')
    
    try {
      // Use SSE streaming for progress updates
      const response = await fetch(`/api/businesses/${business.id}/export-summary?stream=true`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
        },
        body: JSON.stringify({
          business,
          modules,
          qualityLevel: exportQualityLevel,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to start export')
      }

      if (!response.body) {
        throw new Error('No response body')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      // Map step names to short status text (1-2 words max)
      const getStatusText = (step?: string): string => {
        if (!step) return 'Processing'
        
        const statusMap: Record<string, string> = {
          'initialization': 'Starting',
          'connection': 'Connecting',
          'deepAnalysis': 'Analyzing',
          'strategicInsights': 'Insights',
          'marketAnalysis': 'Market',
          'differentiationAnalysis': 'Competitive',
          'synthesizeDocument': 'Writing',
          'pdfGeneration': 'PDF',
          'fallback': 'Fallback',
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
                setExportStatus(statusText)
              }

              // Handle completion
              if (data.type === 'complete' && data.pdfUrl) {
                // Convert base64 data URL to blob
                const base64Data = data.pdfUrl.split(',')[1]
                const binaryString = atob(base64Data)
                const bytes = new Uint8Array(binaryString.length)
                for (let i = 0; i < binaryString.length; i++) {
                  bytes[i] = binaryString.charCodeAt(i)
                }
                const blob = new Blob([bytes], { type: 'application/pdf' })
                const url = window.URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = data.filename || `${business.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-summary-${new Date().toISOString().split('T')[0]}.pdf`
                
                document.body.appendChild(a)
                a.click()
                window.URL.revokeObjectURL(url)
                document.body.removeChild(a)
                
                setExportStatus('')
                setIsExporting(false)
                return
              }

              // Handle errors - show notification but continue with fallback if available
              if (data.type === 'error') {
                // Show error notification to user
                const errorMessage = data.message || data.error || 'Export failed'
                
                // If it's a quota error or mentions fallback, continue with fallback
                // Only log, don't throw - let the process continue
                if (errorMessage.includes('quota') || 
                    errorMessage.includes('fallback') || 
                    errorMessage.includes('Using fallback')) {
                  // Continue - fallback will be used
                  setExportStatus('Fallback')
                  // Don't log as error since we're handling it gracefully
                } else {
                  // Other errors - log but don't throw if we can continue
                  console.warn('Export warning:', errorMessage)
                  setExportStatus('Error')
                }
              }
            } catch (parseError) {
              // Ignore parse errors for non-JSON lines (like heartbeat comments)
            }
          }
        }
      }
    } catch (error) {
      console.error('Error exporting summary:', error)
      alert(error instanceof Error ? error.message : 'Failed to export summary. Please try again.')
      setExportStatus('')
    } finally {
      setIsExporting(false)
    }
  }

  const wizardFields: Array<{ key: keyof MustFields; label: string; value: string }> = wizardData
    ? [
        {
          key: 'businessOrOfferingName',
          label: MUST_FIELDS_TEMPLATE.businessOrOfferingName.label,
          value: wizardData.businessOrOfferingName,
        },
        {
          key: 'targetMarket',
          label: MUST_FIELDS_TEMPLATE.targetMarket.label,
          value: wizardData.targetMarket,
        },
        {
          key: 'coreCustomerNeedOrDesire',
          label: MUST_FIELDS_TEMPLATE.coreCustomerNeedOrDesire.label,
          value: wizardData.coreCustomerNeedOrDesire,
        },
        {
          key: 'valueProposition',
          label: MUST_FIELDS_TEMPLATE.valueProposition.label,
          value: wizardData.valueProposition,
        },
        {
          key: 'shortTermBusinessGoals',
          label: MUST_FIELDS_TEMPLATE.shortTermBusinessGoals.label,
          value: wizardData.shortTermBusinessGoals,
        },
      ]
    : []

  return (
    <div className="space-y-8 lg:space-y-12">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-border/50 bg-gradient-to-br from-card via-card/95 to-card/90 p-8 lg:p-12 backdrop-blur-sm shadow-xl">
        {/* Decorative Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-gradient-brand opacity-10 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 blur-3xl" />
        </div>

        <div className="relative z-10">
          {/* Main Container: Left content (icon, title, completion) and Right buttons */}
          <div className="flex items-start gap-6">
            {/* Left Container: Icon, Title/Subtitle, and Completion Badge */}
            <div className="flex-1 min-w-0">
              {/* Icon and Title/Subtitle Row */}
              <div className="flex items-start gap-6 mb-3">
                {/* Icon with enhanced styling */}
                <div className="relative flex-shrink-0">
                  <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
                  <div className="relative flex h-20 w-20 lg:h-24 lg:w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-4xl lg:text-5xl transition-transform duration-300 hover:scale-110">
                    🏢
                  </div>
                </div>
                
                <div className="flex-1 min-w-0 pt-2">
                  {/* Business Title and Description */}
                  <h1 className="mb-3 font-heading text-4xl lg:text-5xl font-bold text-gradient-brand leading-tight">
                    {business.name}
                  </h1>
                  {business.description && (
                    <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
                      {business.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Completion Badge - Left-aligned underneath the icon */}
              {business.wizardCompletedAt && (
                <div className="flex items-center mt-3">
                  <div className="flex items-center gap-2 rounded-full bg-muted/50 px-4 py-2 backdrop-blur-sm border border-border/50">
                    <svg
                      className="h-5 w-5 text-primary"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <span className="text-sm font-medium text-foreground">
                      Completed on <span className="text-primary font-semibold">{formatDate(business.wizardCompletedAt)}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Container: Action Buttons - Stacked vertically */}
            <div className="flex flex-col gap-3 flex-shrink-0 pt-2">
              <Link
                href={`/wizard?businessId=${business.id}`}
                className="group relative overflow-hidden rounded-full border-2 border-primary bg-gradient-brand px-8 py-4 text-base font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg whitespace-nowrap"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000" />
                <span className="relative z-10 flex items-center gap-3">
                  <svg
                    className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                  Edit Wizard
                </span>
              </Link>
              <ExportQualityDropdown
                selectedQuality={exportQualityLevel}
                onQualitySelect={(quality) => {
                  setExportQualityLevel(quality)
                  handleExportSummary()
                }}
                isExporting={isExporting}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <BusinessOverviewTabs
        tabs={allTabs}
        activeTabId={activeTabId}
        onTabChange={setActiveTabId}
        onAddModule={handleAddModuleClick}
        onAddBrandToneGuide={handleAddBrandToneGuide}
        onDeleteModule={onModuleDelete}
      />

      {/* Tab Content */}
      {activeTab.type === 'overview' ? (
        <>
          {wizardFields.length > 0 ? (
            <OverviewDashboard
              wizardData={wizardData || {}}
              enhancedData={enhancedData}
              layout={layout}
              isLoading={isEnhancing}
            />
          ) : (
            <div className="relative overflow-hidden rounded-2xl border-2 border-border bg-card/60 p-16 text-center backdrop-blur-sm">
              <div className="absolute inset-0 bg-gradient-brand-subtle opacity-50" />
              <div className="relative z-10">
                <div className="mb-6 flex justify-center">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-2xl bg-gradient-brand opacity-20 blur-xl" />
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow text-5xl">
                      📋
                    </div>
                  </div>
                </div>
                <h3 className="mb-3 font-heading text-2xl font-bold text-foreground">
                  No wizard data available
                </h3>
                <p className="mb-8 text-base text-muted-foreground max-w-md mx-auto">
                  This business doesn't have any wizard data yet. Complete the wizard to see your business overview here.
                </p>
                <Link
                  href={`/wizard?businessId=${business.id}`}
                  className="inline-flex items-center gap-3 rounded-full border-2 border-primary bg-gradient-brand px-8 py-4 text-base font-semibold text-primary-foreground shadow-glow transition-all duration-300 hover:scale-105 hover:shadow-glow-lg"
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                  Start Wizard
                </Link>
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* Module Content */}
      {activeTab.type === 'module' && activeModule && (
        <ModuleView
          module={activeModule}
          business={business}
          onUpdate={onModuleUpdate}
          onStatusChange={onModuleStatusChange}
        />
      )}

      {/* Module Manager */}
      {showModuleManager && (
        <div className="mt-8">
          <ModuleManager
            businessId={business.id}
            existingModules={modules}
            onModuleAdd={handleModuleAdd}
            onModuleClick={(module) => {
              setActiveTabId(module.id)
              setShowModuleManager(false)
            }}
          />
        </div>
      )}
    </div>
  )
}

