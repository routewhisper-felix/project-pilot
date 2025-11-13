'use client'

import { useState, useEffect, useRef } from 'react'
import { StorageFactory } from '@/lib/storage/storage.factory'
import type { StorageService } from '@/lib/storage/storage.service'
import { logger } from '@/lib/errors/logger'

/**
 * Hook for accessing storage service
 * 
 * Provides a singleton instance of StorageService that persists across renders.
 * Automatically initializes on first use.
 */
export function useStorage(): StorageService | null {
  const [storageService, setStorageService] = useState<StorageService | null>(null)
  const isInitializingRef = useRef(false)

  useEffect(() => {
    if (storageService || isInitializingRef.current) {
      return
    }

    isInitializingRef.current = true

    try {
      const service = StorageFactory.create()
      setStorageService(service)
    } catch (error) {
      logger.error('Failed to initialize storage service', error instanceof Error ? error : new Error(String(error)))
    } finally {
      isInitializingRef.current = false
    }
  }, [storageService])

  return storageService
}

