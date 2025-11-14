import { StorageFactory } from '@/lib/storage/storage.factory'
import { validationErrorResponse, handleApiError } from '@/lib/utils/api-response'
import type { ModuleType } from '@/lib/modules/types'
import { isValidModuleType } from '@/lib/modules/types'
import type { ExportQualityLevel } from '@/lib/business/export/types'
import { logger } from '@/lib/errors/logger'
import type { MustFields } from '@/lib/wizard/templates'
import type { Business, BusinessModule } from '@/lib/storage/types'
import { getModuleGeneratorRegistry, registerDefaultModuleGenerators } from '@/lib/modules/generators/registry'
import { extractErrorInfo } from '@/lib/utils/error-extractor'

/**
 * Request body interface for module generation
 */
interface GenerateModuleRequest {
  businessId: string
  moduleId: string
  moduleType: string
  qualityLevel?: ExportQualityLevel
  business?: Business
  modules?: BusinessModule[]
}

/**
 * Validate generate module request
 */
function validateGenerateRequest(body: unknown): {
  valid: boolean
  errors?: Record<string, string>
  data?: GenerateModuleRequest
} {
  if (typeof body !== 'object' || body === null) {
    return {
      valid: false,
      errors: { body: 'Request body must be an object' },
    }
  }

  const request = body as Partial<GenerateModuleRequest>
  const errors: Record<string, string> = {}

  if (!request.businessId) {
    errors.businessId = 'Business ID is required'
  }

  if (!request.moduleId) {
    errors.moduleId = 'Module ID is required'
  }

  if (!request.moduleType) {
    errors.moduleType = 'Module type is required'
  } else if (!isValidModuleType(request.moduleType)) {
    errors.moduleType = 'Invalid module type'
  }

  const validQualityLevels: ExportQualityLevel[] = ['simple', 'standard', 'detailed', 'expert']
  if (request.qualityLevel && !validQualityLevels.includes(request.qualityLevel)) {
    errors.qualityLevel = 'Invalid quality level'
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors }
  }

  return {
    valid: true,
    data: {
      businessId: request.businessId!,
      moduleId: request.moduleId!,
      moduleType: request.moduleType!,
      qualityLevel: request.qualityLevel || 'simple',
      business: request.business,
      modules: request.modules,
    },
  }
}

/**
 * Fetch or use provided business data
 */
async function getBusinessData(
  businessId: string,
  providedBusiness?: Business
): Promise<{ business: Business | null; error?: Response }> {
  if (providedBusiness) {
    logger.info('Using provided business data', { businessId, name: providedBusiness.name })
    return { business: providedBusiness }
  }

  const storageService = StorageFactory.create('dual')
  logger.info('Fetching business from storage', { businessId })
  const business = await storageService.getBusiness(businessId)

  if (!business) {
    logger.error('Business not found in storage', { businessId, storageMode: storageService.getMode() })
    return {
      business: null,
      error: validationErrorResponse(
        {
          businessId:
            'Business not found. Please ensure the business is saved to the database or provide business data in the request.',
        },
        'Business not found. The business may only exist in browser storage and needs to be synced to the database, or business data must be provided in the request body.'
      ),
    }
  }

  return { business }
}

/**
 * Fetch or use provided modules data
 */
async function getModulesData(
  businessId: string,
  providedModules?: BusinessModule[]
): Promise<BusinessModule[]> {
  if (providedModules) {
    logger.info('Using provided modules', {
      count: providedModules.length,
      moduleIds: providedModules.map((m) => m.id),
    })
    return providedModules
  }

  const storageService = StorageFactory.create('dual')
  logger.info('Fetching modules from storage', { businessId })
  const modules = await storageService.getModules(businessId)
  logger.info('Found modules in storage:', {
    count: modules.length,
    moduleIds: modules.map((m) => m.id),
  })
  return modules
}

/**
 * POST /api/modules/generate
 * 
 * Generate module content using LLM with streaming progress updates
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    logger.info('Generate module request:', { body })

    // Validate request
    const validation = validateGenerateRequest(body)
    if (!validation.valid) {
      logger.error('Validation failed', { errors: validation.errors })
      return validationErrorResponse(validation.errors!, 'Validation failed')
    }

    const { businessId, moduleId, moduleType, qualityLevel, business: providedBusiness, modules: providedModules } = validation.data!

    // Register default generators if not already registered
    try {
      await registerDefaultModuleGenerators()
    } catch (error) {
      logger.error('Failed to register module generators', error)
      return validationErrorResponse(
        { moduleType: 'Failed to initialize module generators' },
        'Failed to initialize module generators'
      )
    }

    // Get generator from registry
    const generatorRegistry = getModuleGeneratorRegistry()
    const generator = generatorRegistry.get(moduleType as ModuleType)

    if (!generator) {
      logger.error('Validation failed: moduleType not supported', {
        moduleType,
        availableTypes: generatorRegistry.getAllTypes(),
      })
      return validationErrorResponse(
        {
          moduleType:
            'Module type not supported for generation. No generator available for this module type.',
        },
        'Module type not supported for generation'
      )
    }

    // Fetch or use provided business data
    const { business, error: businessError } = await getBusinessData(businessId, providedBusiness)
    if (businessError) {
      return businessError
    }

    if (!business) {
      logger.error('Business is null after fetch')
      return validationErrorResponse({ businessId: 'Business not found' }, 'Business not found')
    }

    logger.info('Business found', {
      businessId,
      name: business.name,
      wizardCompleted: business.wizardCompleted,
    })

    // Fetch or use provided modules data
    const modules = await getModulesData(businessId, providedModules)

    const module = modules.find((m) => m.id === moduleId)
    if (!module) {
      logger.error('Module not found', { moduleId, availableModules: modules.map((m) => m.id) })
      return validationErrorResponse({ moduleId: 'Module not found' }, 'Module not found')
    }

    // Verify module belongs to business
    if (module.businessId !== businessId) {
      logger.error('Module does not belong to business', {
        moduleId,
        moduleBusinessId: module.businessId,
        businessId,
      })
      return validationErrorResponse(
        { moduleId: 'Module does not belong to business' },
        'Module does not belong to business'
      )
    }

    // Verify wizard is completed
    if (!business.wizardCompleted || !business.wizardData) {
      logger.error('Business wizard not completed', {
        wizardCompleted: business.wizardCompleted,
        hasWizardData: !!business.wizardData,
      })
      return validationErrorResponse(
        { businessId: 'Business wizard must be completed' },
        'Business wizard must be completed'
      )
    }

    logger.info('All validations passed, starting generation')

    // Create storage service for module operations
    const storageService = StorageFactory.create('dual')
    const storageMode = storageService.getMode()

    // Update module status to 'in-progress'
    // Note: If module only exists in localStorage (client-side), the update will fail on server
    // This is expected behavior - the client will handle the status update
    try {
      await storageService.updateModule(moduleId, { status: 'in-progress' })
      logger.info('Module status updated to in-progress', { moduleId, storageMode })
    } catch (updateError) {
      // Update failed - this is expected if module only exists in localStorage
      logger.info('Module exists in client localStorage only - status will be updated by client', {
        moduleId,
        storageMode,
        note: 'Expected behavior: Module created on client-side will be updated via SSE events.',
      })
      // Continue with generation - client will handle status updates via SSE events
    }

    // Use modules we already fetched

    // Get completed modules data
    const moduleData: Record<string, unknown> = {}
    for (const m of modules) {
      if (m.status === 'completed') {
        moduleData[m.type] = m.data
      }
    }

    // Get wizard data
    const wizardData = business.wizardData as MustFields

    // Create readable stream for SSE
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()

        const sendEvent = (event: string, data: unknown) => {
          try {
            // Check if controller is still open before sending
            if (controller.desiredSize === null) {
              // Controller is closed, skip sending
              logger.warn('SSE controller is closed, skipping event', { event, moduleId })
              return
            }
          const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
          controller.enqueue(encoder.encode(message))
          } catch (error) {
            // Controller might be closed or in invalid state
            logger.warn('Failed to send SSE event', {
              event,
              moduleId,
              error: error instanceof Error ? error.message : String(error),
            })
          }
        }

        try {
          // Send initial progress
          sendEvent('progress', {
            type: 'progress',
            step: 'initialization',
            status: 'started',
            message: `Initializing ${moduleType} generation...`,
            progress: 0,
          })

          // Generate module content using the generator
          // Convert wizardCompletedAt to Date if it's a string
          const wizardCompletedAt = business.wizardCompletedAt
            ? typeof business.wizardCompletedAt === 'string'
              ? new Date(business.wizardCompletedAt)
              : business.wizardCompletedAt
            : null

          logger.info('Calling generator.generate', {
            moduleType,
            moduleId,
            businessName: business.name,
            hasWizardData: !!wizardData,
            modulesCount: modules.length,
            qualityLevel,
          })

          const generatedData = await generator.generate(
            {
              name: business.name,
              description: business.description,
              wizardCompletedAt,
            },
            wizardData,
            modules,
            moduleData,
            qualityLevel
          )

          logger.info('Generator completed successfully', {
            moduleType,
            moduleId,
            hasGeneratedData: !!generatedData,
            dataKeys: generatedData ? Object.keys(generatedData) : [],
          })

          // Send progress update
          sendEvent('progress', {
            type: 'progress',
            step: 'generation',
            status: 'completed',
            message: `${moduleType} generated successfully`,
            progress: 90,
          })

          // Update module with generated data
          // The storage service handles dual mode automatically - it will update both
          // localStorage and database if in dual mode, or just the active adapter
          try {
            await storageService.updateModule(moduleId, {
              data: generatedData,
              status: 'completed',
            })
            logger.info('Module updated with generated data', { 
              moduleId, 
              moduleType,
              storageMode: storageService.getMode(),
            })
          } catch (updateError) {
            // Log error but continue - the completion event includes the data
            // so the client can update locally if server update failed
            const errorInfo = extractErrorInfo(updateError)
            logger.error('Failed to update module with generated data', {
              moduleId,
              moduleType,
              storageMode: storageService.getMode(),
              ...errorInfo,
            })
            // Continue - client will handle the update via the completion event
          }

          // Send completion event with generated data
          // Include generatedData so client can update module locally if server update failed
          sendEvent('complete', {
            type: 'complete',
            status: 'completed',
            message: `${moduleType} generated successfully`,
            progress: 100,
            moduleId,
            data: generatedData, // Include generated data for client-side update
          })
        } catch (error) {
          const errorInfo = extractErrorInfo(error)
          logger.error(`Error generating ${moduleType}`, {
            ...errorInfo,
            moduleId,
            moduleType,
            businessId,
          })

          // Update module status to 'error'
          try {
            await storageService.updateModule(moduleId, {
              status: 'error',
            })
            logger.info('Module status updated to error', {
              moduleId,
              storageMode: storageService.getMode(),
            })
          } catch (updateError) {
            // Log error but continue - the error event will be sent to client
            const updateErrorInfo = extractErrorInfo(updateError)
            logger.error('Failed to update module status to error', {
              moduleId,
              storageMode: storageService.getMode(),
              ...updateErrorInfo,
            })
            // Continue - client will handle the update via the error event
          }

          // Send error event (only if controller is still open)
          try {
            sendEvent('error', {
              type: 'error',
              status: 'failed',
              message: errorInfo.message,
              error: errorInfo.message,
              progress: 0,
            })
          } catch (sendError) {
            // Controller might be closed, log but don't throw
            const sendErrorInfo = extractErrorInfo(sendError)
            logger.warn('Failed to send error event via SSE', {
              moduleId,
              ...sendErrorInfo,
            })
          }
        } finally {
          // Only close if controller is still open
          try {
            if (controller.desiredSize !== null) {
          controller.close()
            }
          } catch (closeError) {
            // Controller might already be closed
            logger.debug('Controller already closed or in invalid state', {
              moduleId,
              error: closeError instanceof Error ? closeError.message : String(closeError),
            })
          }
        }
      },
    })

    // Return SSE response
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    return handleApiError(error, 'Failed to generate module content')
  }
}
