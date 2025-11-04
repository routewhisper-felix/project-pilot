import { NextRequest, NextResponse } from 'next/server'
import type { PromptGetResponse } from '@/lib/types/api'
import { defaultPromptLoader } from '@/lib/prompts'

interface RouteParams {
  params: Promise<{
    version: string
  }>
}

/**
 * GET /api/prompts/[version]
 * Get a prompt by specific version
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const { version } = await params
    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category')
    const name = searchParams.get('name') || 'main'

    if (!category) {
      return NextResponse.json(
        { error: 'Category query parameter is required' },
        { status: 400 }
      )
    }

    // Load the prompt with specific version
    const prompt = await defaultPromptLoader.loadPrompt(category, name, version)

    if (!prompt) {
      return NextResponse.json(
        { error: `Prompt ${category}:${name}@${version} not found` },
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
    console.error('Error getting prompt version:', error)
    return NextResponse.json(
      { error: 'Failed to get prompt version' },
      { status: 500 }
    )
  }
}

