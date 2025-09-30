import { describe, it, expect } from 'vitest';
import { cosineSimilarity } from '@/lib/ai/embeddings';

describe('cosineSimilarity', () => {
  it('returns 1 for identical vectors', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
  });
  it('is symmetric and between -1 and 1', () => {
    const a = [1, 0, 0];
    const b = [0, 1, 0];
    const s1 = cosineSimilarity(a, b);
    const s2 = cosineSimilarity(b, a);
    expect(s1).toBeCloseTo(s2);
    expect(s1).toBeGreaterThanOrEqual(-1);
    expect(s1).toBeLessThanOrEqual(1);
  });
});


