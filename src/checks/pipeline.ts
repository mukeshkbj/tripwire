import type { ChangeSummary, Decision, VerdictResult } from '../decisions/model';
import { candidateDecisions, ScopeIndex } from '../decisions/scopeIndex';
import { applyEvidenceGate } from './evidenceGate';

export interface VerdictLLM {
  judge(change: ChangeSummary, decision: Decision): Promise<VerdictResult>;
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
  const candidates = candidateDecisions(index, change);
  if (candidates.length === 0) return { status: 'no-applicable-decisions', checks: [] };
  const checks = await Promise.all(
    candidates.map(async (decision) => ({
      decision,
      result: applyEvidenceGate(await llm.judge(change, decision), change.text),
    }))
  );
  return { status: 'checked', checks };
}

export function conflictsOf(outcome: CheckOutcome): DecisionCheck[] {
  return outcome.checks.filter((c) => c.result.verdict !== 'complies');
}
