#!/usr/bin/env node
/**
 * Direct test of web scraper tool execution
 */

import { join } from 'path'
import { existsSync, readFileSync } from 'fs'

// Load environment variables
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

async function testDirect() {
  console.log('🧪 Testing Web Scraper Tool Directly')
  console.log('='.repeat(60))
  
  // Import the tool directly
  const { webScraperTool } = await import('../lib/tools/web-scraper')
  
  console.log('Testing with https://vercel.com\n')
  
  try {
    const result = await webScraperTool.execute({
      url: 'https://vercel.com',
      focus: 'all',
      includeMetadata: true,
    })
    
    console.log('Result:', JSON.stringify(result, null, 2))
    
    if (result.success) {
      console.log('\n✅ Tool executed successfully!')
      console.log(`Data keys: ${Object.keys(result.data || {}).join(', ')}`)
    } else {
      console.log('\n❌ Tool execution failed!')
      console.log(`Error: ${result.error}`)
    }
  } catch (error) {
    console.error('\n❌ Error:', error)
    if (error instanceof Error) {
      console.error('Stack:', error.stack)
    }
  }
}

testDirect().catch(console.error)

