import { StorageFactory } from '@/lib/storage/storage.factory'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import type { ModuleData, ModuleStatus } from '@/lib/modules/types'

export async function GET(req: Request, { params }: { params: Promise<{ moduleId: string }> }) {
  try {
    const { moduleId } = await params

    if (!moduleId) {
      return validationErrorResponse({ moduleId: 'Module ID is required' }, 'Module ID is required')
    }

    // Note: StorageService doesn't have getModule by ID, so we'd need to implement that
    // For now, return an error indicating this needs to be implemented
    return validationErrorResponse({ moduleId: 'Get module by ID not yet implemented' }, 'Not implemented')
  } catch (error) {
    return handleApiError(error, 'Failed to get module')
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ moduleId: string }> }) {
  try {
    const { moduleId } = await params
    const body = await req.json()
    const { data, status }: { data?: ModuleData; status?: ModuleStatus } = body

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

export async function DELETE(req: Request, { params }: { params: Promise<{ moduleId: string }> }) {
  try {
    const { moduleId } = await params

    if (!moduleId) {
      return validationErrorResponse({ moduleId: 'Module ID is required' }, 'Module ID is required')
    }

    const storageService = StorageFactory.create()
    await storageService.deleteModule(moduleId)

    return successResponse(null, 'Module deleted successfully')
  } catch (error) {
    return handleApiError(error, 'Failed to delete module')
  }
}

