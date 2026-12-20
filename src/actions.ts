import { checkChange } from './checkAndRecord';
import type { Conflict, DecisionStatus } from './decisions/model';
import { parseDecision } from './decisions/parser';
import { supersede } from './decisions/supersession';
import { summarizeAgentCall } from './normalize';
import * as store from './store';
import { currentDecisions } from './sync';

type Payload = Record<string, unknown>;
interface InvocationContext {
  principal?: { accountId?: string };
}

const text = (v: unknown) => (v == null ? '' : String(v).trim());
const accountOf = (context?: InvocationContext) => context?.principal?.accountId ?? 'unknown';

export async function checkPlan(description: string) {
  if (!description) return { error: 'description is required' };
  const report = await checkChange(summarizeAgentCall('agent-check', description), false);
  return {
    verdict: report.status,
    note:
      report.status === 'unavailable'
        ? 'The AI reviewer could not run, so some decisions were not judged. Treat this as unchecked, not as clear.'
        : undefined,
    ...report,
  };
}

export async function decisionsWithCounts(status?: string) {
  const [decisions, conflicts] = await Promise.all([currentDecisions(), store.listConflicts()]);
  return decisions
    .filter((d) => !status || d.status === status)
    .sort((a, b) => Number(a.id.replace(/\D/g, '')) - Number(b.id.replace(/\D/g, '')))
    .map((d) => ({
      ...d,
      openConflicts: conflicts.filter((c) => c.decisionId === d.id && c.status === 'open').length,
      exceptions: conflicts.filter((c) => c.decisionId === d.id && c.status === 'excepted').length,
    }));
}

export async function conflictsView(filter: { status?: string; targetId?: string; decisionId?: string } = {}) {
  const [conflicts, decisions, exceptions] = await Promise.all([
    store.listConflicts(),
    store.listDecisions(),
    store.listExceptions(),
  ]);
  return conflicts
    .filter((c) => (filter.status ? c.status === filter.status : c.status === 'open' || c.status === 'excepted'))
    .filter((c) => !filter.targetId || c.targetId === filter.targetId)
    .filter((c) => !filter.decisionId || c.decisionId === filter.decisionId)
    .map((c) => {
      const d = decisions.find((x) => x.id === c.decisionId);
      return {
        ...c,
        title: d?.title ?? c.decisionId,
        rule: d?.rule ?? '',
        owner: d?.owner ?? '',
        link: d?.sourceUrl ?? null,
        exception: exceptions.find((e) => e.conflictId === c.id) ?? null,
      };
    });
}

export async function requestException(conflictId: string, reason: string, expiry: string, requestedBy: string) {
  const conflict = await store.getConflict(conflictId);
  if (!conflict) return { error: `conflict not found: ${conflictId}` };
  if (conflict.status !== 'open') return { error: `conflict ${conflictId} is ${conflict.status}, not open` };
  if (!reason) return { error: 'reason is required' };
  if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return { error: 'expiry must be a date like 2027-03-31' };
  await store.saveException({ conflictId, reason, requestedBy, expiry: expiry || undefined });
  return { status: 'exception-requested', conflictId, reason, expiry: expiry || null };
}

export async function approveException(conflictId: string, approver: string) {
  const [conflict, exception] = await Promise.all([store.getConflict(conflictId), store.getException(conflictId)]);
  if (!conflict) return { error: `conflict not found: ${conflictId}` };
  if (!exception || exception.approver) return { error: `no pending exception request for ${conflictId}` };
  await store.saveException({ ...exception, approver });
  const excepted: Conflict = { ...conflict, status: 'excepted', resolvedBy: approver };
  await store.saveConflict(excepted);
  return { status: 'excepted', conflictId, expiry: exception.expiry ?? null };
}

export async function setDecisionStatus(id: string, status: DecisionStatus) {
  const d = await store.getDecision(id);
  if (!d) return { error: `decision not found: ${id}` };
  await store.setStatusOverride(id, status);
  const updated = { ...d, status };
  await store.saveDecision(updated);
  return { decision: updated };
}

export async function supersedeDecision(input: Payload) {
  const decisionId = text(input.decisionId);
  if (!(await store.getDecision(decisionId))) return { error: `decision not found: ${decisionId}` };
  const replacement = {
    ...parseDecision({
      id: text(input.replacementId),
      title: input.title,
      rule: input.rule,
      owner: input.owner,
      status: 'accepted',
    }),
    origin: 'app' as const,
  };
  if (!replacement.id) return { error: 'replacementId is required' };
  const result = supersede(await store.listDecisions(), await store.listConflicts(), decisionId, replacement);
  await store.setStatusOverride(decisionId, 'superseded');
  await Promise.all([...result.decisions.map(store.saveDecision), ...result.conflicts.map(store.saveConflict)]);
  return { superseded: decisionId, replacement: replacement.id };
}

/* Rovo action handlers: (payload, context). Inputs arrive on the payload. */

export const rovoCheck = (p: Payload) => checkPlan(text(p.description));
export const rovoListDecisions = async (p: Payload) => ({ decisions: await decisionsWithCounts(text(p.status) || undefined) });
export async function rovoGetDecision(p: Payload) {
  const id = text(p.id).toUpperCase();
  const decision = (await decisionsWithCounts()).find((d) => d.id === id);
  if (!decision) return { error: `decision not found: ${id}` };
  return { decision, conflicts: await conflictsView({ decisionId: id }) };
}
export const rovoGetConflicts = async (p: Payload) => ({
  conflicts: await conflictsView({ status: text(p.status) || undefined, targetId: text(p.targetId).toUpperCase() || undefined }),
});
export const rovoRequestException = (p: Payload, c?: InvocationContext) =>
  requestException(text(p.conflictId), text(p.reason), text(p.expiry), accountOf(c));
export const rovoApproveException = (p: Payload, c?: InvocationContext) => approveException(text(p.conflictId), accountOf(c));
export const rovoConfirmDecision = (p: Payload) => setDecisionStatus(text(p.id).toUpperCase(), 'accepted');
export const rovoSupersedeDecision = (p: Payload) => supersedeDecision(p);
