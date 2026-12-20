import type { VerdictResult } from '../decisions/model';

export function applyEvidenceGate(result: VerdictResult, changeText: string): VerdictResult {
  if (result.verdict !== 'conflicts') return result;
  const quote = result.quote.trim().toLowerCase();
  const quotePresent = quote.length > 0 && changeText.toLowerCase().includes(quote);
  if (!quotePresent || result.confidence === 'low') {
    return { ...result, verdict: 'unclear' };
  }
  return result;
}
