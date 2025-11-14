import { openai } from '@ai-sdk/openai'
import { generateObject } from 'ai'
import { z } from 'zod'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const suggestionsSchema = z.object({
  suggestions: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe('Array of 2-4 contextual user answer suggestions'),
})

type ConversationStage = 'early' | 'product-details' | 'target-market' | 'problem-solving' | 'deep-research'

/**
 * Detect conversation stage to provide better context for suggestions
 */
function detectConversationStage(messages: Message[]): ConversationStage {
  const lastAssistantMessage = messages
    .filter((msg) => msg.role === 'assistant')
    .slice(-1)[0]
  const lastAssistantContent = lastAssistantMessage?.content || ''
  const lowerContent = lastAssistantContent.toLowerCase()

  // Check for different question types
  if (/target|audience|customer|demographic|who.*buy|who.*use/.test(lowerContent)) {
    return 'target-market'
  }
  if (/challenge|problem|issue|pain|struggle|difficulty/.test(lowerContent)) {
    return 'problem-solving'
  }
  if (/product|service|app|what.*build|what.*create/.test(lowerContent)) {
    return 'product-details'
  }
  if (/research|analyze|investigate|study|market|competitive/.test(lowerContent)) {
    return 'deep-research'
  }

  // Early stage if conversation is short
  if (messages.filter((m) => m.role !== 'system').length <= 2) {
    return 'early'
  }

  return 'early'
}

/**
 * Get intelligent fallback suggestions based on conversation stage
 */
function getFallbackSuggestions(stage: ConversationStage, lastAssistantContent: string): string[] {
  const lowerContent = lastAssistantContent.toLowerCase()

  switch (stage) {
    case 'product-details':
      return [
        'A fitness tracking app for beginners',
        'A meal planning service with recipes',
        'An AI-powered writing assistant',
        'A plant care guide mobile app',
      ]
    case 'target-market':
      return [
        'Young adults aged 18-30',
        'Busy professionals',
        'Small business owners',
        'Parents with young children',
      ]
    case 'problem-solving':
      return [
        'Finding customers',
        'Pricing strategy',
        'Marketing on a budget',
        'Standing out from competitors',
      ]
    case 'deep-research':
      return [
        'Yes, help me research competitors',
        'I need market size data',
        'Find similar products',
        'Analyze pricing strategies',
      ]
    case 'early':
    default:
      // Check if there's a product mentioned in conversation
      const hasProduct = /product|app|service|business|idea|startup/.test(lowerContent)
      if (hasProduct) {
        return [
          'A mobile app for fitness',
          'A SaaS platform for teams',
          'An e-commerce marketplace',
          'A social networking app',
        ]
      }
      return [
        'A fitness app for beginners',
        'A meal planning service',
        'A productivity tool',
        'A social marketplace',
      ]
  }
}

/**
 * Extract the key question from assistant message
 */
function extractQuestion(content: string): string {
  // Extract the last sentence that contains a question mark
  const sentences = content.split(/[.!?]/).filter((s) => s.trim())
  const question = sentences.find((s) => s.includes('?'))
  if (question) {
    return question.trim()
  }
  // If no question mark, return last sentence
  if (sentences.length > 0) {
    return sentences[sentences.length - 1].trim()
  }
  return content.substring(0, 200).trim()
}

/**
 * Generate contextual follow-up suggestions based on conversation history
 * Returns 2-4 concise, actionable suggestions that are user-like answers
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { messages }: { messages: Message[] } = body

    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages are required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Extract the last assistant message
    const lastAssistantMessage = messages
      .filter((msg) => msg.role === 'assistant')
      .slice(-1)[0]

    if (!lastAssistantMessage) {
      return new Response(JSON.stringify({ suggestions: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const lastAssistantContent =
      typeof lastAssistantMessage.content === 'string'
        ? lastAssistantMessage.content
        : ''

    // Detect conversation stage
    const stage = detectConversationStage(messages)

    // Extract the key question
    const question = extractQuestion(lastAssistantContent)

    // Get recent conversation context (last 4 exchanges)
    const recentMessages = messages
      .filter((msg) => msg.role !== 'system')
      .slice(-8) // Last 8 messages (4 exchanges)
      .map((msg) => {
        const content =
          typeof msg.content === 'string' ? msg.content : ''
        return `${msg.role === 'user' ? 'User' : 'Assistant'}: ${content}`
      })
      .join('\n\n')

    // Extract any product/business context mentioned by user
    const userMessages = messages
      .filter((msg) => msg.role === 'user')
      .map((msg) => (typeof msg.content === 'string' ? msg.content : ''))
      .join(' ')
      .toLowerCase()

    const hasProductMention = /product|app|service|business|idea|startup/.test(
      userMessages
    )
    const hasIndustryMention = /healthcare|finance|education|tech|food|fitness/.test(
      userMessages
    )

    // Build context-aware system prompt
    const systemPrompt = `You generate realistic USER ANSWERS to questions the assistant asks.

CRITICAL: These are ANSWERS a USER would give, NOT assistant responses or questions.

EXAMPLES:
- Assistant asks "What's your product about?" → User answers: ["A fitness app for beginners", "A meal planning service", "An AI writing tool"]
- Assistant asks "Who are you targeting?" → User answers: ["Young professionals", "Busy parents", "Small business owners"]
- Assistant asks "What's your biggest challenge?" → User answers: ["Finding customers", "Pricing strategy", "Marketing budget"]

RULES:
1. Generate 2-4 short, realistic user answers (2-8 words each)
2. Make them contextually relevant to the conversation
3. NEVER generate assistant phrases like "Sure", "Of course", "Yes, go ahead"
4. If product context exists, make suggestions relevant to that domain
5. Vary the suggestions to give diverse options`

    // Build user prompt with context
    const contextInfo = []
    if (hasProductMention) {
      contextInfo.push('The user has mentioned a product/business idea in the conversation.')
    }
    if (hasIndustryMention) {
      contextInfo.push('Industry context has been mentioned.')
    }

    const userPrompt = `The assistant just asked: "${question}"

${contextInfo.length > 0 ? `Context: ${contextInfo.join(' ')}\n\n` : ''}Recent conversation:
${recentMessages}

Generate 2-4 realistic USER ANSWERS that directly respond to what the assistant asked.
Make them diverse, relevant, and realistic - like things a real user would say.`

    try {
      const result = await generateObject({
        model: openai('gpt-4o-mini'), // Use cost-effective model for suggestions
        schema: suggestionsSchema,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.9, // Higher temperature for diverse, creative suggestions
      })

      let suggestions = result.object.suggestions

      // Filter out assistant-style responses (safety net)
      const assistantPhrases = [
        'sure',
        'of course',
        'yes',
        "i'm ready",
        'ask away',
        'go ahead',
        'what would you like',
        "what's your question",
        'tell me more',
        'can you',
        'do you have',
        'how does it work',
      ]

      suggestions = suggestions.filter((suggestion) => {
        const lower = suggestion.toLowerCase()
        return !assistantPhrases.some((phrase) => lower.includes(phrase))
      })

      // Ensure we have 2-4 suggestions
      if (suggestions.length > 4) {
        suggestions = suggestions.slice(0, 4)
      }
      if (suggestions.length < 2) {
        // Use intelligent fallbacks based on conversation stage
        const fallbacks = getFallbackSuggestions(stage, lastAssistantContent)
        suggestions = [
          ...suggestions,
          ...fallbacks.filter((f) => !suggestions.includes(f)),
        ].slice(0, 4)
      }

      return new Response(JSON.stringify({ suggestions }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    } catch (error) {
      console.error('Failed to generate suggestions with generateObject:', error)
      // Fallback to intelligent defaults
      const fallbacks = getFallbackSuggestions(stage, lastAssistantContent)
      return new Response(JSON.stringify({ suggestions: fallbacks.slice(0, 4) }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
  } catch (error) {
    console.error('Suggestions API error:', error)
    // Return intelligent fallbacks on error
    return new Response(
      JSON.stringify({
        error: 'Failed to generate suggestions',
        suggestions: [
          'A fitness app for beginners',
          'A meal planning service',
          'A productivity tool',
        ],
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

