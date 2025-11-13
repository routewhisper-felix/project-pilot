import type { MustFields } from '@/lib/wizard/templates'
import { validateWizardData } from '@/lib/wizard/validation'
import { successResponse, validationErrorResponse, handleApiError } from '@/lib/utils/api-response'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { data }: { data: Partial<MustFields> } = body

    if (!data) {
      return validationErrorResponse(
        { data: 'Data is required' },
        'Data is required'
      )
    }

    // Validate the data
    const validation = validateWizardData(data)

    if (!validation.valid) {
      return validationErrorResponse(
        validation.errors ?? {},
        'Validation failed'
      )
    }

    // In a real implementation, this would save to a database
    // For now, we'll just return success
    // The data is already stored in localStorage on the client

    return successResponse(data, 'Wizard data submitted successfully')
  } catch (error) {
    return handleApiError(error, 'Failed to submit wizard data')
  }
}

