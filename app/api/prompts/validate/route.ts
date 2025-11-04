import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const validateRequestSchema = z.object({
  prompt: z.string().min(1),
  category: z.string().optional(),
})

/**
 * POST /api/prompts/validate
 * Validate a prompt's structure and content
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = validateRequestSchema.parse(body)

    // Basic validation - in a real system, this would check:
    // - Prompt structure
    // - Variable references
    // - Tool calls
    // - Content quality

    const issues: Array<{
      type: 'error' | 'warning'
      message: string
      location?: string
    }> = []

    // Check for basic structure
    if (validated.prompt.length < 10) {
      issues.push({
        type: 'warning',
        message: 'Prompt is very short',
      })
    }

    // Check for common issues
    if (!validated.prompt.includes('You are')) {
      issues.push({
        type: 'warning',
        message: 'Prompt may benefit from role definition',
      })
    }

    return NextResponse.json({
      valid: issues.filter((i) => i.type === 'error').length === 0,
      issues,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error validating prompt:', error)
    return NextResponse.json(
      { error: 'Failed to validate prompt' },
      { status: 500 }
    )
  }
}

