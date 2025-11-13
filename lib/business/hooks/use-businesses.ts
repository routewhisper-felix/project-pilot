/**
 * Custom hook for businesses page logic
 * 
 * Manages business data fetching and operations.
 */

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { StorageFactory } from '@/lib/storage/storage.factory'
import type { StorageService } from '@/lib/storage/storage.service'
import type { Business } from '@/lib/storage/types'
import { getOrCreateDefaultUser } from '@/lib/wizard/state'
import { logger } from '@/lib/errors/logger'

interface UseBusinessesReturn {
  businesses: Business[]
  isLoading: boolean
  error: string | null
  storageService: StorageService | null
  loadBusinesses: () => Promise<void>
  createBusiness: (name: string, description: string | null) => Promise<Business | null>
  updateBusiness: (businessId: string, name: string, description: string | null) => Promise<void>
  deleteBusiness: (businessId: string) => Promise<void>
}

/**
 * Custom hook for businesses page functionality
 */
export function useBusinesses(): UseBusinessesReturn {
  const router = useRouter()
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const storageServiceRef = useRef<StorageService | null>(null)

  const loadBusinesses = async () => {
    if (!storageServiceRef.current) return

    try {
      const userId = await getOrCreateDefaultUser(storageServiceRef.current)
      const businessesList = await storageServiceRef.current.getBusinesses(userId)
      setBusinesses(businessesList)
      setError(null)
    } catch (err) {
      logger.error('Error loading businesses', err instanceof Error ? err : new Error(String(err)))
      setError('Failed to load businesses')
    }
  }

  useEffect(() => {
    const initialize = async () => {
      try {
        const storageService = StorageFactory.create()
        storageServiceRef.current = storageService

        // Initialize storage service (migration and consolidation)
        const { initializeStorageService } = await import('@/lib/storage/utils/initialization')
        await initializeStorageService(storageService)

        await loadBusinesses()
      } catch (err) {
        logger.error('Error initializing businesses', err instanceof Error ? err : new Error(String(err)))
        setError('Failed to initialize businesses')
      } finally {
        setIsLoading(false)
      }
    }

    initialize()
  }, [])

  const createBusiness = async (name: string, description: string | null): Promise<Business | null> => {
    if (!storageServiceRef.current) return null

    try {
      const userId = await getOrCreateDefaultUser(storageServiceRef.current)
      const business = await storageServiceRef.current.createBusiness({
        userId,
        name,
        description,
        wizardData: null,
        wizardCompleted: false,
        wizardCompletedAt: null,
      })

      await loadBusinesses()
      return business
    } catch (err) {
      logger.error('Error creating business', err instanceof Error ? err : new Error(String(err)))
      setError('Failed to create business')
      return null
    }
  }

  const updateBusiness = async (businessId: string, name: string, description: string | null): Promise<void> => {
    if (!storageServiceRef.current) return

    try {
      await storageServiceRef.current.updateBusiness(businessId, {
        name,
        description,
      })

      await loadBusinesses()
    } catch (err) {
      logger.error('Error updating business', err instanceof Error ? err : new Error(String(err)))
      setError('Failed to update business')
      throw err
    }
  }

  const deleteBusiness = async (businessId: string): Promise<void> => {
    if (!storageServiceRef.current) return

    try {
      await storageServiceRef.current.deleteBusiness(businessId)
      await loadBusinesses()
    } catch (err) {
      logger.error('Error deleting business', err instanceof Error ? err : new Error(String(err)), {
        businessId,
      })
      setError(`Failed to delete business: ${err instanceof Error ? err.message : 'Unknown error'}`)
      throw err
    }
  }

  return {
    businesses,
    isLoading,
    error,
    storageService: storageServiceRef.current,
    loadBusinesses,
    createBusiness,
    updateBusiness,
    deleteBusiness,
  }
}

