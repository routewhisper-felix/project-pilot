/**
 * API schemas for documentation
 */

import type { EndpointDocumentation } from './index'

/**
 * Schema definitions for API types
 */
export const apiSchemas = {
  ChatRequest: {
    type: 'object',
    properties: {
      messages: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            role: { type: 'string', enum: ['user', 'assistant', 'system'] },
            content: { type: 'string' },
          },
          required: ['role', 'content'],
        },
      },
      agent: { type: 'string', enum: ['researcher', 'validator', 'gap-filler'] },
      promptVersion: { type: 'string' },
      promptVersions: { type: 'array', items: { type: 'string' } },
      context: { type: 'object' },
    },
    required: ['messages'],
  },
  ChatResponse: {
    type: 'object',
    properties: {
      content: { type: 'string' },
      agent: { type: 'string' },
      promptVersion: { type: 'string' },
      metadata: { type: 'object' },
    },
  },
  TestSimulateRequest: {
    type: 'object',
    properties: {
      promptVersion: { type: 'string' },
      promptVersions: { type: 'array', items: { type: 'string' } },
      scenarios: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant', 'system'] },
                  content: { type: 'string' },
                },
              },
            },
          },
        },
      },
      agent: { type: 'string', enum: ['researcher', 'validator', 'gap-filler'] },
    },
    required: ['scenarios'],
  },
  TestCompareRequest: {
    type: 'object',
    properties: {
      promptVersions: { type: 'array', items: { type: 'string' }, minItems: 2 },
      scenarios: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            messages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant', 'system'] },
                  content: { type: 'string' },
                },
              },
            },
          },
        },
      },
      agent: { type: 'string', enum: ['researcher', 'validator', 'gap-filler'] },
    },
    required: ['promptVersions', 'scenarios'],
  },
}

