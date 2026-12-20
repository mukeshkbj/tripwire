import { describe, expect, it } from 'vitest';
import { applyEvidenceGate } from './evidenceGate';

const text = 'Add a Redis cache in services/payments\n to speed up   lookups.';

describe('evidence gate', () => {
  it('keeps a conflicts verdict whose quote appears in the change text', () => {
    const out = applyEvidenceGate({ verdict: 'conflicts', quote: 'Redis cache', confidence: 'high' }, text);
    expect(out.verdict).toBe('conflicts');
  });

  it('ignores case and whitespace differences', () => {
    const out = applyEvidenceGate({ verdict: 'conflicts', quote: 'payments to speed UP lookups', confidence: 'high' }, text);
    expect(out.verdict).toBe('conflicts');
  });

  it('downgrades conflicts and drops the quote when it is absent', () => {
    const out = applyEvidenceGate({ verdict: 'conflicts', quote: 'MongoDB cluster', confidence: 'high' }, text);
    expect(out).toMatchObject({ verdict: 'unclear', quote: '' });
  });

  it('rejects quotes that are too short or too long to be evidence', () => {
    expect(applyEvidenceGate({ verdict: 'conflicts', quote: 'a', confidence: 'high' }, text).verdict).toBe('unclear');
    const long = 'x'.repeat(201);
    expect(applyEvidenceGate({ verdict: 'conflicts', quote: long, confidence: 'high' }, long).quote).toBe('');
  });

  it('downgrades low-confidence conflicts but keeps a valid quote', () => {
    const out = applyEvidenceGate({ verdict: 'conflicts', quote: 'Redis cache', confidence: 'low' }, text);
    expect(out).toMatchObject({ verdict: 'unclear', quote: 'Redis cache' });
  });

  it('passes complies and unclear through untouched', () => {
    for (const verdict of ['complies', 'unclear'] as const) {
      const r = { verdict, quote: 'anything', confidence: 'low' as const };
      expect(applyEvidenceGate(r, text).verdict).toBe(verdict);
    }
  });
});
