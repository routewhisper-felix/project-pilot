#!/usr/bin/env node
/**
 * Test script to verify web scraper tool is working and being triggered
 */

import { join } from 'path'
import { existsSync, readFileSync } from 'fs'

// Load environment variables from .env.local
function loadEnvLocal() {
  try {
    const envLocalPath = join(process.cwd(), '.env.local')
    if (existsSync(envLocalPath)) {
      const envContent = readFileSync(envLocalPath, 'utf-8')
      const envLines = envContent.split('\n')
      
      for (const line of envLines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        
        const match = trimmed.match(/^([^=]+)=(.*)$/)
        if (match) {
          const key = match[1].trim()
          let value = match[2].trim()
          
          if ((value.startsWith('"') && value.endsWith('"')) || 
              (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1)
          }
          
          if (!process.env[key]) {
            process.env[key] = value
          }
        }
      }
    }
  } catch (error) {
    // Silently fail
  }
}

loadEnvLocal()

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000'

interface TestResult {
  toolCalled: boolean
  toolName?: string
  toolArgs?: unknown
  toolResult?: unknown
  error?: string
  responseText: string
}

/**
 * Parse SSE stream to check for tool calls
 */
async function parseSSEStreamForTools(stream: ReadableStream): Promise<TestResult> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let responseText = ''
  const toolCalls: Array<{ name: string; args: unknown; result?: unknown }> = []

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n')

      for (const line of lines) {
        if (!line.trim() || line.trim() === ':') continue

        // Parse AI SDK data stream format
        // Format: 0: text, 1: tool call, 2: tool result, 3: error, 9: tool call (alternative format)
        if (line.startsWith('0:')) {
          const content = line.slice(2).trim()
          if (content) {
            try {
              const parsed = JSON.parse(content)
              if (parsed.type === 'text-delta' && parsed.textDelta) {
                responseText += parsed.textDelta
              } else if (typeof parsed === 'string') {
                responseText += parsed
              } else if (parsed.text) {
                responseText += parsed.text
              }
            } catch {
              responseText += content
            }
          }
        } else if (line.startsWith('1:') || line.startsWith('9:')) {
          // Tool call (both formats)
          const content = line.slice(2).trim()
          if (content) {
            try {
              const parsed = JSON.parse(content)
              if (parsed.type === 'tool-call' || parsed.toolCallId || parsed.toolName) {
                toolCalls.push({
                  name: parsed.toolName || parsed.name || 'unknown',
                  args: parsed.args || parsed.arguments || {},
                  toolCallId: parsed.toolCallId,
                })
                console.log(`🔍 Found tool call: ${parsed.toolName}`, parsed.args)
              }
            } catch {
              // Ignore
            }
          }
        } else if (line.startsWith('2:') || line.startsWith('10:')) {
          // Tool result
          const content = line.slice(2).trim()
          if (content) {
            try {
              const parsed = JSON.parse(content)
              if (parsed.type === 'tool-result' || parsed.toolCallId) {
                const toolCallId = parsed.toolCallId || parsed.id
                const existing = toolCalls.find((tc, idx) => idx === toolCalls.length - 1)
                if (existing) {
                  existing.result = parsed.result
                }
              }
            } catch {
              // Ignore
            }
          }
        } else if (line.startsWith('3:')) {
          // Error message
          const content = line.slice(2).trim()
          if (content) {
            try {
              const parsed = JSON.parse(content)
              if (parsed.error || parsed.message) {
                console.log(`⚠️  Error received:`, parsed.error || parsed.message)
              }
            } catch {
              // Might be plain text error
              if (content && content !== 'null' && content !== 'undefined') {
                console.log(`⚠️  Error message:`, content)
              }
            }
          }
        } else if (line.startsWith('data: ')) {
          const content = line.slice(6).trim()
          if (content) {
            try {
              const data = JSON.parse(content)
              if (data.content) responseText += data.content
              if (data.text) responseText += data.text
              if (data.toolCalls) {
                for (const tc of data.toolCalls) {
                  toolCalls.push({
                    name: tc.name || tc.toolName,
                    args: tc.arguments || tc.args || {},
                  })
                }
              }
              if (data.toolResults) {
                for (const tr of data.toolResults) {
                  const existing = toolCalls.find((tc) => tc.name === tr.toolName)
                  if (existing) {
                    existing.result = tr.result
                  }
                }
              }
            } catch {
              // Ignore
            }
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
  }

  const webScraperCall = toolCalls.find((tc) => tc.name === 'web_scraper')

  return {
    toolCalled: !!webScraperCall,
    toolName: webScraperCall?.name,
    toolArgs: webScraperCall?.args,
    toolResult: webScraperCall?.result,
    responseText: responseText.trim(),
  }
}

/**
 * Test web scraper tool
 */
async function testWebScraper(): Promise<void> {
  console.log('🧪 Testing Web Scraper Tool')
  console.log('='.repeat(60))
  console.log(`API Base URL: ${API_BASE_URL}\n`)

  // Test message that should trigger web scraper
  // Using a real website that should work reliably
  const testMessage = "I have a company at https://vercel.com, can you help me improve it?"

  console.log(`📨 Sending test message: "${testMessage}"\n`)

  try {
    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: testMessage,
          },
        ],
        agent: 'researcher',
        promptVersion: '1.0.0',
      }),
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.status} - ${await response.text()}`)
    }

    if (!response.body) {
      throw new Error('No response body')
    }

    // Check response headers
    const contentType = response.headers.get('content-type') || ''
    console.log(`Content-Type: ${contentType}`)
    
    // Read raw response for debugging
    const responseClone = response.clone()
    const rawText = await responseClone.text()
    console.log(`\nRaw response preview (first 500 chars):`)
    console.log(rawText.substring(0, 500))
    
    // Parse again from original stream
    const result = await parseSSEStreamForTools(response.body)

    console.log('\n📊 Results:')
    console.log('─'.repeat(60))
    console.log(`Tool Called: ${result.toolCalled ? '✅ YES' : '❌ NO'}`)
    
    if (result.toolCalled) {
      console.log(`Tool Name: ${result.toolName}`)
      console.log(`Tool Arguments:`, JSON.stringify(result.toolArgs, null, 2))
      
      if (result.toolResult) {
        console.log(`\nTool Result Preview:`)
        const resultStr = JSON.stringify(result.toolResult, null, 2)
        console.log(resultStr.substring(0, 500) + (resultStr.length > 500 ? '...' : ''))
      } else {
        console.log(`\n⚠️  Tool was called but no result was received yet`)
      }
    } else {
      console.log(`\n❌ web_scraper tool was NOT called`)
      console.log(`This might mean:`)
      console.log(`  - The prompt isn't instructing the agent to use the tool`)
      console.log(`  - The tool isn't registered properly`)
      console.log(`  - The agent didn't recognize the URL in the message`)
    }

    console.log(`\n💬 Response Text Preview:`)
    console.log(result.responseText.substring(0, 200) + (result.responseText.length > 200 ? '...' : ''))

    console.log('\n' + '='.repeat(60))
    
    if (result.toolCalled) {
      console.log('✅ Test PASSED: web_scraper tool was called!')
    } else {
      console.log('❌ Test FAILED: web_scraper tool was NOT called')
      process.exit(1)
    }
  } catch (error) {
    console.error('\n❌ Test Error:', error)
    console.error('\nMake sure:')
    console.error('  1. The dev server is running (pnpm dev)')
    console.error('  2. The API endpoint is accessible')
    console.error('  3. OPENAI_API_KEY is set in .env.local')
    process.exit(1)
  }
}

testWebScraper().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})

