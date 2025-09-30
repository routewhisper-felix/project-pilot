import { generateText } from 'ai';
import { getDefaultModel } from '@/lib/ai/providers';

type PitchInput = {
  business: {
    identifier?: string | null;
    oneLiner?: string | null;
    targetMarket?: string | null;
    coreNeed?: string | null;
    valueProposition?: string | null;
  };
  persona: {
    name: string;
    assumptions?: string | null;
    evidence?: string | null;
  };
};

export async function runPitchValidation(input: PitchInput) {
  const model = getDefaultModel();
  const prompt = `You are the persona described below. Read the business pitch and answer in strict JSON.
Persona Name: ${input.persona.name}
Assumptions: ${input.persona.assumptions ?? ''}
Evidence: ${input.persona.evidence ?? ''}

Business Identifier: ${input.business.identifier ?? ''}
One-liner: ${input.business.oneLiner ?? ''}
Target Market: ${input.business.targetMarket ?? ''}
Core Need: ${input.business.coreNeed ?? ''}
Value Proposition: ${input.business.valueProposition ?? ''}

Return JSON with keys: score_clarity (0-10), score_relevance (0-10), score_interest (0-10),
top_pros (array of strings, max 3), top_cons (array of strings, max 3),
final_comment (string, <= 80 words).`;

  const { text } = await generateText({ model, prompt });
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  const json = start >= 0 && end >= 0 ? text.slice(start, end + 1) : '{}';
  const parsed = JSON.parse(json);
  return parsed;
}

export function ensurePitchTemplate() {
  // Returns a static schema for evaluation mapping
  return {
    key: 'pitch_v1',
    schema: {
      fields: [
        { key: 'score_clarity', type: 'number' },
        { key: 'score_relevance', type: 'number' },
        { key: 'score_interest', type: 'number' },
        { key: 'top_pros', type: 'string[]' },
        { key: 'top_cons', type: 'string[]' },
        { key: 'final_comment', type: 'string' },
      ],
    },
  } as const;
}


