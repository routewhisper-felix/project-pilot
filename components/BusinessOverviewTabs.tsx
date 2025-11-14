'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import type { BusinessModule } from '@/lib/storage/types'
import type { ModuleStatus } from '@/lib/modules/types'
import { getModuleDefinition } from '@/lib/modules/types'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { QUALITY_LEVEL_CONFIG, DISABLED_QUALITY_LEVELS } from '@/lib/business/export/types'
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog'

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
  onAddBrandToneGuide?: (qualityLevel: ExportQualityLevel) => Promise<void>
  onDeleteModule?: (moduleId: string) => Promise<void>
}


export default function BusinessOverviewTabs({
  tabs,
  activeTabId,
  onTabChange,
  onAddModule,
  onAddBrandToneGuide,
  onDeleteModule,
}: BusinessOverviewTabsProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [hoveredModule, setHoveredModule] = useState<string | null>(null)
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null)
  const [submenuPosition, setSubmenuPosition] = useState<{ top: number; left: number } | null>(null)
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean
    moduleId: string | null
    moduleLabel: string
  }>({
    isOpen: false,
    moduleId: null,
    moduleLabel: '',
  })
  const [isDeleting, setIsDeleting] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const menuItemRef = useRef<HTMLDivElement>(null)
  const submenuRef = useRef<HTMLDivElement>(null)


  // Calculate and update dropdown position
  const updateDropdownPosition = useCallback(() => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setDropdownPosition({
        top: rect.top,
        left: rect.right + 8, // 8px gap to the right
        width: 256, // w-64
      })
    }
  }, [])

  // Calculate submenu position when hovering
  const updateSubmenuPosition = useCallback(() => {
    if (menuItemRef.current && hoveredModule === 'brand-tone-guide') {
      const rect = menuItemRef.current.getBoundingClientRect()
      setSubmenuPosition({
        top: rect.top,
        left: rect.right + 8, // 8px gap to the right
      })
    }
  }, [hoveredModule])

  // Calculate dropdown position when opening and update on scroll/resize
  useEffect(() => {
    if (isDropdownOpen) {
      updateDropdownPosition()
      window.addEventListener('scroll', updateDropdownPosition, true)
      window.addEventListener('resize', updateDropdownPosition)
      return () => {
        window.removeEventListener('scroll', updateDropdownPosition, true)
        window.removeEventListener('resize', updateDropdownPosition)
      }
    } else {
      setDropdownPosition(null)
      setHoveredModule(null)
      setSubmenuPosition(null)
    }
  }, [isDropdownOpen, updateDropdownPosition])

  // Update submenu position when hovering
  useEffect(() => {
    if (hoveredModule === 'brand-tone-guide') {
      updateSubmenuPosition()
      window.addEventListener('scroll', updateSubmenuPosition, true)
      window.addEventListener('resize', updateSubmenuPosition)
      return () => {
        window.removeEventListener('scroll', updateSubmenuPosition, true)
        window.removeEventListener('resize', updateSubmenuPosition)
      }
    } else {
      setSubmenuPosition(null)
    }
  }, [hoveredModule, updateSubmenuPosition])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current &&
        dropdownRef.current &&
        !buttonRef.current.contains(event.target as Node) &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
        setHoveredModule(null)
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDropdownOpen])

  const qualityLevels: ExportQualityLevel[] = ['simple', 'standard', 'detailed', 'expert']

  const handleBrandToneGuideQualitySelect = async (qualityLevel: ExportQualityLevel) => {
    if (!onAddBrandToneGuide) return
    
    try {
      await onAddBrandToneGuide(qualityLevel)
      setIsDropdownOpen(false)
      setHoveredModule(null)
    } catch (error) {
      console.error('Error adding brand tone guide:', error)
      // Keep dropdown open on error so user can retry
    }
  }

  const handleAddModuleClick = () => {
    if (onAddModule) {
      setIsDropdownOpen(!isDropdownOpen)
    }
  }

  const handleDeleteClick = (e: React.MouseEvent, tab: Tab) => {
    e.stopPropagation()
    if (tab.module) {
      setDeleteDialog({
        isOpen: true,
        moduleId: tab.module.id,
        moduleLabel: tab.label,
      })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.moduleId || !onDeleteModule) return

    setIsDeleting(true)
    try {
      await onDeleteModule(deleteDialog.moduleId)
      setDeleteDialog({ isOpen: false, moduleId: null, moduleLabel: '' })
    } catch (error) {
      console.error('Error deleting module:', error)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDeleteCancel = () => {
    if (!isDeleting) {
      setDeleteDialog({ isOpen: false, moduleId: null, moduleLabel: '' })
    }
  }

  return (
    <>
      <div className="relative mb-8">
        {/* Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <div className="flex items-center gap-2 min-w-0">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId
              const moduleDef = tab.module ? getModuleDefinition(tab.module.type) : null

              return (
                <div
                  key={tab.id}
                  className="group relative flex items-center gap-0"
                >
                  {/* Tab Button */}
                  <button
                    onClick={(e) => {
                      // Don't change tab if clicking on delete button
                      const target = e.target as HTMLElement
                      if (target.closest('[data-delete-button]')) {
                        return
                      }
                      onTabChange(tab.id)
                    }}
                    className={`relative flex items-center gap-2 rounded-full border-2 px-4 py-2.5 text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
                      isActive
                        ? 'border-primary bg-gradient-brand text-primary-foreground shadow-glow'
                        : 'border-border bg-card/50 text-foreground hover:border-primary/50 hover:bg-card hover:shadow-sm'
                    } ${
                      tab.module && onDeleteModule ? 'pr-2' : ''
                    }`}
                  >
                    {/* Icon */}
                    {(tab.icon || moduleDef?.icon) && (
                      <span className="text-base">{tab.icon || moduleDef?.icon}</span>
                    )}

                    {/* Label */}
                    <span>{tab.label}</span>

                    {/* Delete button for modules (not Overview) - using div to avoid nested button */}
                    {tab.module && onDeleteModule && (
                      <div
                        data-delete-button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          if (tab.module) {
                            setDeleteDialog({
                              isOpen: true,
                              moduleId: tab.module.id,
                              moduleLabel: tab.label,
                            })
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.stopPropagation()
                            if (tab.module) {
                              setDeleteDialog({
                                isOpen: true,
                                moduleId: tab.module.id,
                                moduleLabel: tab.label,
                              })
                            }
                          }
                        }}
                        onMouseDown={(e) => {
                          // Stop event from bubbling to parent button
                          e.stopPropagation()
                        }}
                        role="button"
                        tabIndex={0}
                        className="relative z-10 ml-2 rounded-full p-0.5 hover:bg-destructive/20 hover:text-destructive focus:outline-none focus:ring-2 focus:ring-destructive focus:ring-offset-2 cursor-pointer"
                        aria-label={`Delete ${tab.label}`}
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </div>
                    )}

                    {/* Active indicator */}
                    {isActive && (
                      <div className="absolute inset-0 rounded-full bg-gradient-brand opacity-20 blur-md pointer-events-none" />
                    )}
                  </button>
                </div>
              )
            })}

            {/* Add Module Button */}
            {onAddModule && (
              <div className="relative">
                <button
                  ref={buttonRef}
                  onClick={handleAddModuleClick}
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
                  <svg
                    className={`h-3 w-3 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
              </div>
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

      {/* Dropdown Menu */}
      {isDropdownOpen && dropdownPosition && typeof window !== 'undefined' && createPortal(
        <div
          ref={dropdownRef}
          className="fixed rounded-xl border-2 border-border bg-card/95 backdrop-blur-sm shadow-xl z-[9999] overflow-hidden"
          style={{
            top: `${dropdownPosition.top}px`,
            left: `${dropdownPosition.left}px`,
            width: `${dropdownPosition.width}px`, // 256px - same as export summary dropdown
          }}
        >
          <div className="p-2">
            {/* Brand & Tone Guide Option */}
            <div
              ref={menuItemRef}
              className="relative"
              onMouseEnter={() => {
                setHoveredModule('brand-tone-guide')
                // Calculate position immediately
                if (menuItemRef.current) {
                  const rect = menuItemRef.current.getBoundingClientRect()
                  setSubmenuPosition({
                    top: rect.top,
                    left: rect.right + 8,
                  })
                }
              }}
              onMouseLeave={() => {
                // Don't close immediately - use a longer delay to allow clicking on submenu
                // The submenu's own mouseLeave handler will manage closing
              }}
            >
              <button
                type="button"
                className="w-full text-left px-4 py-3 rounded-lg transition-all duration-200 border-2 border-transparent hover:border-primary/50 hover:bg-muted/50 flex items-center justify-between"
              >
                <span className="font-semibold text-foreground">🎨 Brand & Tone Guide</span>
                <svg
                  className="h-4 w-4 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Quality Level Submenu - Separate Portal */}
      {hoveredModule === 'brand-tone-guide' && submenuPosition && typeof window !== 'undefined' && createPortal(
        <div
          ref={submenuRef}
          data-submenu
          className="fixed rounded-xl border-2 border-border bg-card/95 backdrop-blur-sm shadow-xl z-[10000] overflow-hidden"
          style={{
            top: `${submenuPosition.top}px`,
            left: `${submenuPosition.left}px`,
            width: '256px', // Same width as export summary dropdown (w-64)
          }}
          onMouseEnter={() => {
            setHoveredModule('brand-tone-guide')
          }}
          onMouseLeave={(e) => {
            // Only close if not moving back to menu item
            const relatedTarget = e.relatedTarget as HTMLElement | null
            if (relatedTarget && !menuItemRef.current?.contains(relatedTarget)) {
              // Longer delay to allow clicking
              setTimeout(() => {
                if (!submenuRef.current?.matches(':hover') && !menuItemRef.current?.matches(':hover')) {
                  setHoveredModule(null)
                }
              }, 300)
            }
          }}
        >
          <div className="p-2">
            {qualityLevels.map((quality) => {
              const config = QUALITY_LEVEL_CONFIG[quality]
              const qualityLabel = quality.charAt(0).toUpperCase() + quality.slice(1)
              const isDisabled = DISABLED_QUALITY_LEVELS.includes(quality)

              return (
                <button
                  key={quality}
                  type="button"
                  onMouseDown={(e) => {
                    // Prevent menu from closing when clicking
                    e.stopPropagation()
                  }}
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    
                    if (!isDisabled && onAddBrandToneGuide) {
                      // Close menus first
                      setHoveredModule(null)
                      setIsDropdownOpen(false)
                      
                      // Call handler immediately
                      handleBrandToneGuideQualitySelect(quality).catch((error) => {
                        console.error('Error in handleBrandToneGuideQualitySelect:', error)
                      })
                    }
                  }}
                  disabled={isDisabled}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 border-2 ${
                    isDisabled
                      ? 'border-transparent opacity-50 cursor-not-allowed'
                      : 'border-transparent hover:border-primary/50 hover:bg-muted/50 cursor-pointer active:bg-muted'
                  }`}
                >
                  <div className="mb-1">
                    <span className={`font-semibold ${isDisabled ? 'text-muted-foreground' : 'text-foreground'}`}>
                      {qualityLabel}
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className={isDisabled ? 'text-muted-foreground/70' : 'text-muted-foreground'}>
                      {config.description}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        title="Delete Module"
        message={`Are you sure you want to delete "${deleteDialog.moduleLabel}"? This will permanently delete the module and all its data. This action cannot be undone.`}
        isLoading={isDeleting}
        confirmLabel="Delete Module"
        cancelLabel="Cancel"
      />
    </>
  )
}

