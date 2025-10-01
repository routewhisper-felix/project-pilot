import { openai } from '@ai-sdk/openai';

export type ProviderModel = ReturnType<typeof openai>;

export function getDefaultModel(): ProviderModel {
  const name = process.env.OPENAI_MODEL || 'gpt-4-turbo';
  const hasApiKey = !!process.env.OPENAI_API_KEY;
  console.log('[ai.providers] getDefaultModel:', { modelName: name, hasApiKey });
  return openai(name);
}


