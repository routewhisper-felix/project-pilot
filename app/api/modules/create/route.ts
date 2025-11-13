import { StorageFactory } from '@/lib/storage/storage.factory'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import type { ModuleType, ModuleData } from '@/lib/modules/types'
import { isValidModuleType } from '@/lib/modules/types'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { businessId, moduleType, moduleData = {} }: { businessId: string; moduleType: string; moduleData?: ModuleData } = body

    if (!businessId) {
      return validationErrorResponse({ businessId: 'Business ID is required' }, 'Business ID is required')
    }

    if (!moduleType) {
      return validationErrorResponse({ moduleType: 'Module type is required' }, 'Module type is required')
    }

    if (!isValidModuleType(moduleType)) {
      return validationErrorResponse({ moduleType: 'Invalid module type' }, 'Invalid module type')
    }

    const storageService = StorageFactory.create()
    const module = await storageService.addModuleToBusiness(businessId, moduleType, moduleData)

    return successResponse(module, 'Module created successfully')
  } catch (error) {
    return handleApiError(error, 'Failed to create module')
  }
}

