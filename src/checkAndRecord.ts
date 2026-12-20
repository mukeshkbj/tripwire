import { runCheck, summarizeOutcome, type OutcomeSummary } from './checks/pipeline';
import { reconcileConflicts } from './checks/reconcile';
import type { ChangeSummary, Conflict } from './decisions/model';
import { buildScopeIndex } from './decisions/scopeIndex';
import { forgeLlm } from './forgeLlm';
import { commentOnIssue } from './api';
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

/** The one comment Tripwire posts when a conflict first opens on an issue. */
export function conflictComment(f: CheckFinding): string[] {
  return [
    `Tripwire: this issue may conflict with ${f.decisionId} "${f.title}" (owner: ${f.owner}).`,
    `Rule: ${f.rule}`,
    `Evidence in this issue: "${f.evidence}"`,
    ...(f.link ? [`Decision: ${f.link}`] : []),
    'Open the Tripwire panel on this issue to request an exception, or change the plan and check again. Tripwire warns and never blocks.',
  ];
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
  const writes = reconcileConflicts(existing, findings, report.unavailableDecisionIds);
  await Promise.all(writes.map(store.saveConflict));
  if (change.targetType === 'issue') {
    const isNew = (c: Conflict) => c.status === 'open' && c.verdict === 'conflicts' && !existing.some((e) => e.id === c.id);
    for (const c of writes.filter(isNew)) {
      const f = report.findings.find((x) => x.decisionId === c.decisionId)!;
      await commentOnIssue(change.targetId, conflictComment(f)).catch((e) => console.warn(`tripwire: comment failed: ${e}`));
    }
  }
  await store.saveCheckRun({
    targetId: change.targetId,
    at: report.checkedAt,
    status: report.status,
    decisionIds: report.checkedDecisionIds,
    unavailableDecisionIds: report.unavailableDecisionIds,
  });
  return report;
}
