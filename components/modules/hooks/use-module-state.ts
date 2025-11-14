/**
 * Hook for managing module component state
 * 
 * Provides shared state management for module components.
 */

import { useMemo } from 'react'
import type { BusinessModule } from '@/lib/storage/types'
import type { ModuleStatus } from '@/lib/modules/types'

interface UseModuleStateOptions {
  module: BusinessModule
}

interface ModuleState {
  status: ModuleStatus
  isPending: boolean
  isInProgress: boolean
  isCompleted: boolean
  isError: boolean
  data: Record<string, unknown> | undefined
}

/**
 * Hook for managing module state
 */
export function useModuleState({ module }: UseModuleStateOptions): ModuleState {
  const state = useMemo(() => {
    return {
      status: module.status,
      isPending: module.status === 'pending',
      isInProgress: module.status === 'in-progress',
      isCompleted: module.status === 'completed',
      isError: module.status === 'error',
      data: module.data,
    }
  }, [module.status, module.data])

  return state
}

