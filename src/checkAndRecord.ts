import { runCheck, summarizeOutcome, type OutcomeSummary } from './checks/pipeline';
import { reconcileConflicts } from './checks/reconcile';
import type { ChangeSummary, Conflict } from './decisions/model';
import { buildScopeIndex } from './decisions/scopeIndex';
import { forgeLlm } from './forgeLlm';
import * as store from './store';
import { currentDecisions } from './sync';

export interface CheckFinding {
  decisionId: string;
  title: string;
  rule: string;
  owner: string;
  link: string | null;
  verdict: 'conflicts' | 'unclear';
  evidence: string;
  why: string | null;
}

export interface CheckReport {
  status: OutcomeSummary['status'] | 'no-register';
  checkedAt: string;
  decisionsInRegister: number;
  checkedDecisionIds: string[];
  unavailableDecisionIds: string[];
  findings: CheckFinding[];
}

export const conflictId = (decisionId: string, targetId: string) => `tw-${decisionId}-${targetId}`;

/**
 * Check one change against the register. With `record`, conflicts for the
 * target are written and reconciled, and the run is kept for the issue panel.
 */
export async function checkChange(change: ChangeSummary, record: boolean): Promise<CheckReport> {
  const decisions = await currentDecisions();
  if (decisions.length === 0) {
    return {
      status: 'no-register',
      checkedAt: new Date().toISOString(),
      decisionsInRegister: 0,
      checkedDecisionIds: [],
      unavailableDecisionIds: [],
      findings: [],
    };
  }
  const outcome = await runCheck(change, buildScopeIndex(decisions), forgeLlm);
  const summary = summarizeOutcome(outcome);
  const report: CheckReport = {
    status: summary.status,
    checkedAt: new Date().toISOString(),
    decisionsInRegister: decisions.length,
    checkedDecisionIds: outcome.checks.map((c) => c.decision.id),
    unavailableDecisionIds: summary.unjudgedDecisionIds,
    findings: summary.findings.map(({ decision, result }) => ({
      decisionId: decision.id,
      title: decision.title,
      rule: decision.rule,
      owner: decision.owner,
      link: decision.sourceUrl ?? null,
      verdict: result.verdict === 'conflicts' ? 'conflicts' : 'unclear',
      evidence: result.quote,
      why: result.clause ?? null,
    })),
  };
  console.log(
    `tripwire: ${change.targetType} ${change.targetId} -> ${report.status}; checked ${report.checkedDecisionIds.join(',') || 'none'}`
  );
  if (!record) return report;

  const findings: Conflict[] = report.findings.map((f) => ({
    id: conflictId(f.decisionId, change.targetId),
    decisionId: f.decisionId,
    targetType: change.targetType,
    targetId: change.targetId,
    verdict: f.verdict,
    evidence: f.evidence,
    why: f.why ?? undefined,
    status: 'open',
  }));
  const existing = (await store.listConflicts()).filter((c) => c.targetId === change.targetId);
  await Promise.all(reconcileConflicts(existing, findings, report.unavailableDecisionIds).map(store.saveConflict));
  await store.saveCheckRun({
    targetId: change.targetId,
    at: report.checkedAt,
    status: report.status,
    decisionIds: report.checkedDecisionIds,
    unavailableDecisionIds: report.unavailableDecisionIds,
  });
  return report;
}
