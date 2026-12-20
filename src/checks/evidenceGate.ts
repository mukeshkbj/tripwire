import type { VerdictResult } from '../decisions/model';

export const MIN_QUOTE = 8;
export const MAX_QUOTE = 200;

const squash = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * A conflict must quote the change: 8 to 200 characters that appear in the
 * change text (case and whitespace ignored), with high confidence. Otherwise
 * it becomes `unclear` and the rejected quote is dropped.
 */
export function applyEvidenceGate(result: VerdictResult, changeText: string): VerdictResult {
  if (result.verdict !== 'conflicts') return result;
  const quote = squash(result.quote);
  const quoted = quote.length >= MIN_QUOTE && quote.length <= MAX_QUOTE && squash(changeText).includes(quote);
  if (quoted && result.confidence === 'high') return result;
  return { ...result, verdict: 'unclear', quote: quoted ? result.quote : '' };
}
