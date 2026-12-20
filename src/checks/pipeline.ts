import type { ChangeSummary, Decision, VerdictResult } from '../decisions/model';
import { candidateDecisions, ScopeIndex } from '../decisions/scopeIndex';
import { applyEvidenceGate } from './evidenceGate';
import { UNAVAILABLE } from './verdict';

/** Parallel model calls per check; keeps a busy register under Forge LLM rate limits. */
export const JUDGE_CONCURRENCY = 3;

/** Most decisions the semantic fallback may hand to the judge. */
export const SHORTLIST_MAX = 3;

export interface VerdictLLM {
  judge(change: ChangeSummary, decision: Decision): Promise<VerdictResult>;
  /** Ids of decisions that could apply when no scope key matched (synonyms, other wording); null when the model could not answer. */
  shortlist?(change: ChangeSummary, decisions: Decision[]): Promise<string[] | null>;
}

export interface DecisionCheck {
  decision: Decision;
  result: VerdictResult;
}

export interface CheckOutcome {
  status: 'no-applicable-decisions' | 'checked';
  checks: DecisionCheck[];
}

export async function runCheck(
  change: ChangeSummary,
  index: ScopeIndex,
  llm: VerdictLLM
): Promise<CheckOutcome> {
  let candidates = candidateDecisions(index, change);
  if (candidates.length === 0 && llm.shortlist && index.active.length > 0) {
    const shortlisted = await llm.shortlist(change, index.active);
    if (shortlisted === null) {
      return { status: 'checked', checks: index.active.map((decision) => ({ decision, result: UNAVAILABLE })) };
    }
    const ids = new Set(shortlisted);
    candidates = index.active.filter((d) => ids.has(d.id)).slice(0, SHORTLIST_MAX);
  }
  if (candidates.length === 0) return { status: 'no-applicable-decisions', checks: [] };
  const checks: DecisionCheck[] = new Array(candidates.length);
  let next = 0;
  const worker = async () => {
    while (next < candidates.length) {
      const i = next++;
      const decision = candidates[i];
      checks[i] = { decision, result: applyEvidenceGate(await llm.judge(change, decision), change.text) };
    }
  };
  await Promise.all(Array.from({ length: Math.min(JUDGE_CONCURRENCY, candidates.length) }, worker));
  return { status: 'checked', checks };
}

export interface OutcomeSummary {
  status: 'clear' | 'conflicts' | 'unclear' | 'unavailable' | 'no-applicable-decisions';
  findings: DecisionCheck[];
  unjudgedDecisionIds: string[];
}

/** Findings to record, decisions the model could not judge, and the headline status for the target. */
export function summarizeOutcome(outcome: CheckOutcome): OutcomeSummary {
  if (outcome.status === 'no-applicable-decisions') {
    return { status: 'no-applicable-decisions', findings: [], unjudgedDecisionIds: [] };
  }
  const unjudged = outcome.checks.filter((c) => c.result.unavailable);
  const findings = outcome.checks.filter((c) => !c.result.unavailable && c.result.verdict !== 'complies');
  const status = findings.some((c) => c.result.verdict === 'conflicts')
    ? 'conflicts'
    : unjudged.length > 0
      ? 'unavailable'
      : findings.length > 0
        ? 'unclear'
        : 'clear';
  return { status, findings, unjudgedDecisionIds: unjudged.map((c) => c.decision.id) };
}
