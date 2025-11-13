/**
 * API request/response types
 */

import type { VersionSelector } from './prompts'

export interface ChatRequest {
  messages: Array<{
    role: 'user' | 'assistant' | 'system'
    content?: string  // Legacy format
    text?: string     // New format
    parts?: Array<{   // v6 parts format
      type: string
      text?: string
      [key: string]: unknown
    }>
    [key: string]: unknown // Allow additional properties
  }>
  agent?: string
  promptVersion?: string
  promptVersions?: string[]
  context?: Record<string, unknown>
}

export interface ChatResponse {
  content: string
  agent?: string
  promptVersion?: string
  metadata?: Record<string, unknown>
}

export interface PromptListRequest {
  category?: string
  status?: string
}

export interface PromptListResponse {
  prompts: Array<{
    id: string
    name: string
    category: string
    versions: string[]
    latestStable?: string
    latestBeta?: string
  }>
}

export interface PromptGetRequest {
  category: string
  name: string
  selector?: VersionSelector
}

export interface PromptGetResponse {
  prompt: {
    id: string
    name: string
    category: string
    version: string
    content: string
    metadata: {
      version: string
      status: string
      createdAt: string
      description?: string
    }
  }
}

export interface TestSimulateRequest {
  promptVersion?: string
  promptVersions?: string[]
  scenarios: Array<{
    name: string
    messages: Array<{
      role: 'user' | 'assistant' | 'system'
      content: string
    }>
  }>
  agent?: string
}

export interface TestSimulateResponse {
  results: Array<{
    scenario: string
    promptVersion: string
    response: string
    metrics?: {
      tokensUsed?: number
      responseTime?: number
      qualityScore?: number
    }
  }>
}

export interface TestCompareRequest {
  promptVersions: string[]
  scenarios: Array<{
    name: string
    messages: Array<{
      role: 'user' | 'assistant' | 'system'
      content: string
    }>
  }>
  agent?: string
}

export interface TestCompareResponse {
  comparison: Array<{
    scenario: string
    versions: Array<{
      version: string
      response: string
      metrics?: {
        tokensUsed?: number
        responseTime?: number
        qualityScore?: number
      }
    }>
  }>
}

