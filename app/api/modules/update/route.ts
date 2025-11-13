import { StorageFactory } from '@/lib/storage/storage.factory'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

export async function PUT(req: Request) {
  try {
    const body = await req.json()
    const {
      moduleId,
      data,
      status,
    }: {
      moduleId: string
      data?: ModuleData
      status?: ModuleStatus
    } = body

    if (!moduleId) {
      return validationErrorResponse({ moduleId: 'Module ID is required' }, 'Module ID is required')
    }

    if (!data && !status) {
      return validationErrorResponse(
        { data: 'Either data or status must be provided' },
        'Either data or status must be provided'
      )
    }

    const storageService = StorageFactory.create()
    const updates: { data?: ModuleData; status?: ModuleStatus } = {}
    if (data !== undefined) updates.data = data
    if (status !== undefined) updates.status = status

    const updatedModule = await storageService.updateModule(moduleId, updates)

    return successResponse(updatedModule, 'Module updated successfully')
  } catch (error) {
    return handleApiError(error, 'Failed to update module')
  }
}

