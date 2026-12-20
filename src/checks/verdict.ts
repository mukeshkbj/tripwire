import type { VerdictResult } from '../decisions/model';

export const UNAVAILABLE: VerdictResult = { verdict: 'unclear', quote: '', confidence: 'low', unavailable: true };

/** Ids from a shortlist reply that name a known decision; anything unreadable is an empty list. */
export function parseShortlist(raw: string, known: string[]): string[] {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return [];
  try {
    const ids = (JSON.parse(m[0]) as { ids?: unknown }).ids;
    const valid = new Set(known);
    return Array.isArray(ids) ? ids.map((x) => String(x).toUpperCase()).filter((x) => valid.has(x)) : [];
  } catch {
    return [];
  }
}

/** Parse the judge model's JSON reply; anything unreadable counts as unavailable. */
export function parseVerdict(raw: string): VerdictResult {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return UNAVAILABLE;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return UNAVAILABLE;
  }
  const verdict = parsed.verdict === 'conflicts' || parsed.verdict === 'complies' ? parsed.verdict : 'unclear';
  return {
    verdict,
    quote: typeof parsed.quote === 'string' ? parsed.quote : '',
    clause: typeof parsed.clause === 'string' ? parsed.clause : undefined,
    confidence: parsed.confidence === 'high' ? 'high' : 'low',
  };
}
