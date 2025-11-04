import { NextRequest, NextResponse } from 'next/server'
import type {
  PromptListRequest,
  PromptListResponse,
  PromptGetRequest,
  PromptGetResponse,
} from '@/lib/types/api'
import { defaultPromptLoader } from '@/lib/prompts'
import { extractVersionSelector, createVersionContext } from '@/lib/prompts/selector'

/**
 * GET /api/prompts
 * List available prompts
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category') || undefined
    const status = searchParams.get('status') || undefined

    // In a real implementation, this would query the prompt registry
    // For now, return a placeholder response
    const response: PromptListResponse = {
      prompts: [
        {
          id: 'researcher:main',
          name: 'main',
          category: 'researcher',
          versions: ['1.0.0'],
          latestStable: '1.0.0',
        },
        {
          id: 'validator:main',
          name: 'main',
          category: 'validator',
          versions: ['1.0.0'],
          latestStable: '1.0.0',
        },
      ],
    }

    // Filter by category if provided
    if (category) {
      response.prompts = response.prompts.filter((p) => p.category === category)
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error listing prompts:', error)
    return NextResponse.json(
      { error: 'Failed to list prompts' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/prompts
 * Get a specific prompt with version selection
 */
export async function POST(request: NextRequest) {
  try {
    const body: PromptGetRequest = await request.json()
    const { category, name, selector } = body

    if (!category || !name) {
      return NextResponse.json(
        { error: 'Category and name are required' },
        { status: 400 }
      )
    }

    // Extract version selector from request if not provided in body
    const context = createVersionContext(request)
    const versionSelector = selector || extractVersionSelector(context)

    // Load the prompt
    const prompt = await defaultPromptLoader.loadPrompt(
      category,
      name,
      versionSelector.version || '1.0.0' // Default to 1.0.0 for now
    )

    if (!prompt) {
      return NextResponse.json(
        { error: `Prompt ${category}:${name} not found` },
        { status: 404 }
      )
    }

    const response: PromptGetResponse = {
      prompt: {
        id: prompt.id,
        name: prompt.name,
        category: prompt.category,
        version: prompt.version,
        content: prompt.content,
        metadata: {
          version: prompt.metadata.version,
          status: prompt.metadata.status,
          createdAt: prompt.metadata.createdAt,
          description: prompt.metadata.description,
        },
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error getting prompt:', error)
    return NextResponse.json(
      { error: 'Failed to get prompt' },
      { status: 500 }
    )
  }
}

