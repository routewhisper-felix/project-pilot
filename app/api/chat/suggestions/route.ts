import { openai } from '@ai-sdk/openai'
import { generateText } from 'ai'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
}

/**
 * Generate contextual follow-up suggestions based on conversation history
 * Returns 2-4 concise, actionable suggestions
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

    // Create a focused prompt for generating suggestions
    const conversationContext = messages
      .filter((msg) => msg.role !== 'system')
      .map((msg) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n')

    const systemPrompt = `You generate natural follow-up suggestions that a USER would say in response to the assistant's message.

CRITICAL: These are USER responses, not questions the chatbot would ask. Generate things a human would naturally say when replying to what the assistant just told them.

Generate 2-4 brief, natural responses that a user might say. They should:
- Be things a USER would say (not questions the chatbot would ask)
- Sound like natural human responses to what the assistant just said
- Be conversational and casual—like talking to a friend
- Be concise (maximum 8-10 words)
- Make sense as a reply to the assistant's last message

Examples of GOOD suggestions (what a user would say):
- "I'm not sure where to start"
- "How do I find my target customers?"
- "That makes sense, what's next?"
- "I'm struggling with pricing"
- "Can you tell me more about that?"
- "What should I focus on first?"
- "I don't have a website yet"
- "That sounds good, let's do it"

Examples of BAD suggestions (these are questions the chatbot would ask, not user responses):
- "What's your biggest challenge right now?" ❌ (chatbot would ask this)
- "Who are you trying to reach?" ❌ (chatbot would ask this)
- "What are the next steps you would like to take?" ❌ (too formal, chatbot question)

Return ONLY a JSON array of strings, nothing else. Example format: ["How do I find them?", "What should I ask them?", "I'm not sure where to start"]`

    const userPrompt = `Based on this conversation, generate 2-4 natural USER responses that make sense as replies to the assistant's last message:

${conversationContext}

Generate suggestions that a user would naturally say in response to the assistant's message. These should be user responses, not questions the chatbot would ask.

Return a JSON array of suggestion strings.`

    const result = await generateText({
      model: openai('gpt-4o-mini'), // Fast and cost-effective for suggestions, but still good quality
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.8, // Higher temperature for more natural, varied suggestions
      maxTokens: 200,
    })

    // Parse the JSON response
    let suggestions: string[] = []
    try {
      const text = result.text.trim()
      // Handle cases where the model might wrap the response in markdown code blocks
      const jsonMatch = text.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        suggestions = JSON.parse(jsonMatch[0])
      } else {
        suggestions = JSON.parse(text)
      }
    } catch (parseError) {
      console.error('Failed to parse suggestions:', parseError)
      // Fallback: return default suggestions (user responses, not chatbot questions)
      suggestions = [
        'Tell me more about that',
        'How do I get started?',
        'What should I focus on first?',
      ]
    }

    // Ensure we have 2-4 suggestions
    if (suggestions.length > 4) {
      suggestions = suggestions.slice(0, 4)
    }
    if (suggestions.length < 2) {
      suggestions = [
        ...suggestions,
        'Tell me more about that',
        'How do I get started?',
      ].slice(0, 4)
    }

    return new Response(JSON.stringify({ suggestions }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Suggestions API error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate suggestions',
        suggestions: [
          'Tell me more about that',
          'How do I get started?',
        ]
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

