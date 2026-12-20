import { describe, expect, it } from 'vitest';
import { applyEvidenceGate } from './evidenceGate';

const text = 'Add a Redis cache in services/payments to speed up lookups.';

describe('evidence gate', () => {
  it('keeps a conflicts verdict whose quote appears in the change text', () => {
    const out = applyEvidenceGate(
      { verdict: 'conflicts', quote: 'Redis cache', confidence: 'high' },
      text
    );
    expect(out.verdict).toBe('conflicts');
  });

  it('downgrades conflicts when the quote is absent', () => {
    const out = applyEvidenceGate(
      { verdict: 'conflicts', quote: 'MongoDB cluster', confidence: 'high' },
      text
    );
    expect(out.verdict).toBe('unclear');
  });

  it('downgrades low-confidence conflicts even with a valid quote', () => {
    const out = applyEvidenceGate(
      { verdict: 'conflicts', quote: 'Redis cache', confidence: 'low' },
      text
    );
    expect(out.verdict).toBe('unclear');
  });

  it('passes complies and unclear through untouched', () => {
    for (const verdict of ['complies', 'unclear'] as const) {
      const r = { verdict, quote: 'anything', confidence: 'low' as const };
      expect(applyEvidenceGate(r, text).verdict).toBe(verdict);
    }
  });
});
