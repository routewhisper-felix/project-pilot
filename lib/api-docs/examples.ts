/**
 * API usage examples
 */

export const examples = {
  chat: {
    basic: {
      description: 'Basic chat with default agent',
      request: {
        url: '/api/chat',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          messages: [
            {
              role: 'user',
              content: 'Help me research my target market',
            },
          ],
        },
      },
      response: {
        status: 200,
        body: {
          content: 'Streaming response...',
        },
      },
    },
    withAgent: {
      description: 'Chat with specific agent',
      request: {
        url: '/api/chat?agent=researcher',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          messages: [
            {
              role: 'user',
              content: 'Research competitors for a SaaS product',
            },
          ],
        },
      },
      response: {
        status: 200,
        body: {
          content: '[Researcher Agent] Processing: Research competitors...',
          agent: 'researcher',
          promptVersion: '1.0.0',
        },
      },
    },
    withVersion: {
      description: 'Chat with specific prompt version',
      request: {
        url: '/api/chat?promptVersion=1.2.3',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Prompt-Version': '1.2.3',
        },
        body: {
          messages: [
            {
              role: 'user',
              content: 'Validate this content',
            },
          ],
          agent: 'validator',
          promptVersion: '1.2.3',
        },
      },
      response: {
        status: 200,
        body: {
          content: '[Validator Agent] Validating: Validate this content',
          agent: 'validator',
          promptVersion: '1.2.3',
        },
      },
    },
    compareVersions: {
      description: 'Compare multiple prompt versions',
      request: {
        url: '/api/chat?promptVersions=1.2.3,1.3.0',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          messages: [
            {
              role: 'user',
              content: 'Test message',
            },
          ],
          promptVersions: ['1.2.3', '1.3.0'],
        },
      },
    },
  },
  testSimulate: {
    singleVersion: {
      description: 'Simulate conversation with single prompt version',
      request: {
        url: '/api/test/simulate',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          promptVersion: '1.0.0',
          scenarios: [
            {
              name: 'Research competitors',
              messages: [
                {
                  role: 'user',
                  content: 'Research competitors for SaaS',
                },
              ],
            },
          ],
          agent: 'researcher',
        },
      },
      response: {
        status: 200,
        body: {
          results: [
            {
              scenario: 'Research competitors',
              promptVersion: '1.0.0',
              response: 'Response content...',
              metrics: {
                responseTime: 1234,
              },
            },
          ],
        },
      },
    },
    multipleVersions: {
      description: 'Test multiple prompt versions',
      request: {
        url: '/api/test/simulate',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          promptVersions: ['1.0.0', '1.1.0', '1.2.0'],
          scenarios: [
            {
              name: 'Validation test',
              messages: [
                {
                  role: 'user',
                  content: 'Validate this content',
                },
              ],
            },
          ],
          agent: 'validator',
        },
      },
    },
  },
  testCompare: {
    description: 'Compare multiple versions side-by-side',
    request: {
      url: '/api/test/compare',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: {
        promptVersions: ['1.0.0', '1.1.0'],
        scenarios: [
          {
            name: 'Market research',
            messages: [
              {
                role: 'user',
                content: 'Research target market',
              },
            ],
          },
        ],
        agent: 'researcher',
      },
    },
    response: {
      status: 200,
      body: {
        comparison: [
          {
            scenario: 'Market research',
            versions: [
              {
                version: '1.0.0',
                response: 'Response from v1.0.0...',
                metrics: {
                  responseTime: 1200,
                },
              },
              {
                version: '1.1.0',
                response: 'Response from v1.1.0...',
                metrics: {
                  responseTime: 1100,
                },
              },
            ],
          },
        ],
      },
    },
  },
  prompts: {
    list: {
      description: 'List all available prompts',
      request: {
        url: '/api/prompts?category=researcher',
        method: 'GET',
      },
      response: {
        status: 200,
        body: {
          prompts: [
            {
              id: 'researcher:main',
              name: 'main',
              category: 'researcher',
              versions: ['1.0.0'],
              latestStable: '1.0.0',
            },
          ],
        },
      },
    },
    get: {
      description: 'Get specific prompt with version',
      request: {
        url: '/api/prompts',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: {
          category: 'researcher',
          name: 'main',
          selector: {
            version: '1.0.0',
          },
        },
      },
      response: {
        status: 200,
        body: {
          prompt: {
            id: 'researcher:main:v1.0.0',
            name: 'main',
            category: 'researcher',
            version: '1.0.0',
            content: 'Prompt content...',
            metadata: {
              version: '1.0.0',
              status: 'stable',
              createdAt: '2024-01-01T00:00:00Z',
            },
          },
        },
      },
    },
  },
}

