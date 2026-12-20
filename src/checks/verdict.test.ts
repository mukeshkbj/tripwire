import { describe, expect, it } from 'vitest';
import { parseShortlist, parseVerdict, UNAVAILABLE } from './verdict';

describe('parseVerdict', () => {
  it('reads JSON wrapped in prose or code fences', () => {
    const raw = 'Here you go:\n```json\n{"verdict":"conflicts","quote":"Redis cache","clause":"new datastore","confidence":"high"}\n```';
    expect(parseVerdict(raw)).toEqual({ verdict: 'conflicts', quote: 'Redis cache', clause: 'new datastore', confidence: 'high' });
  });

  it('maps unknown verdicts to unclear with low confidence', () => {
    expect(parseVerdict('{"verdict":"maybe"}')).toEqual({ verdict: 'unclear', quote: '', clause: undefined, confidence: 'low' });
  });

  it('treats unreadable output as unavailable', () => {
    expect(parseVerdict('I cannot help with that')).toBe(UNAVAILABLE);
    expect(parseVerdict('{"verdict": conflicts')).toBe(UNAVAILABLE);
  });
});

describe('parseShortlist', () => {
  it('keeps known ids only and tolerates prose around the JSON', () => {
    expect(parseShortlist('Sure: {"ids":["dec-9","DEC-77"]}', ['DEC-9', 'DEC-2'])).toEqual(['DEC-9']);
  });

  it('returns an empty list for unreadable replies', () => {
    expect(parseShortlist('no idea', ['DEC-9'])).toEqual([]);
    expect(parseShortlist('{"ids": "DEC-9"}', ['DEC-9'])).toEqual([]);
  });
});
