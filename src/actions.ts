import { canGovern, userCanSeeIssue } from './api';
import { checkChange } from './checkAndRecord';
import { checkExpiry } from './decisions/exceptions';
import type { Conflict } from './decisions/model';
import { normalizeId } from './decisions/parser';
import { supersede } from './decisions/supersession';
import { summarizeAgentCall } from './normalize';
import * as store from './store';
import { currentDecisions } from './sync';

type Payload = Record<string, unknown>;

const text = (v: unknown) => (v == null ? '' : String(v).trim());
const today = () => new Date().toISOString().slice(0, 10);
const projectOf = (issueKey: string) => issueKey.split('-')[0];
const idNumber = (id: string) => Number(id.replace(/\D/g, '')) || 0;
const fail = (error: string) => ({ error });
const NOT_ALLOWED = 'Only a Jira admin or an admin of this project can do this.';

export async function checkPlan(description: string) {
  if (!description) return fail('description is required');
  const report = await checkChange(summarizeAgentCall('agent-check', description.slice(0, 4000)), false);
  const notes: Record<string, string> = {
    unavailable: 'The AI reviewer could not run, so some decisions were not judged. Treat this plan as unchecked, not as clear.',
    'no-register':
      'No decisions are connected here. Use Tripwire from Jira, and connect a register on the Tripwire Decisions project page. The plan is unchecked.',
  };
  return { verdict: report.status, note: notes[report.status], ...report };
}

export async function decisionsWithCounts(status?: string) {
  const decisions = await currentDecisions();
  const conflicts = await store.listConflicts();
  return decisions
    .filter((d) => !status || d.status === status)
    .sort((a, b) => idNumber(a.id) - idNumber(b.id) || a.id.localeCompare(b.id))
    .map((d) => ({
      ...d,
      openConflicts: conflicts.filter((c) => c.decisionId === d.id && c.status === 'open').length,
      exceptions: conflicts.filter((c) => c.decisionId === d.id && c.status === 'excepted').length,
    }));
}

export interface ConflictFilter {
  status?: string;
  targetId?: string;
  decisionId?: string;
  projectKey?: string;
}

export async function conflictsView(filter: ConflictFilter = {}) {
  const [conflicts, decisions, exceptions] = await Promise.all([
    store.listConflicts(),
    store.listDecisions(),
    store.listExceptions(),
  ]);
  return conflicts
    .filter((c) => (filter.status ? c.status === filter.status : c.status === 'open' || c.status === 'excepted'))
    .filter((c) => !filter.targetId || c.targetId === filter.targetId)
    .filter((c) => !filter.decisionId || c.decisionId === filter.decisionId)
    .filter((c) => !filter.projectKey || projectOf(c.targetId) === filter.projectKey)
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
  if (!conflict) return fail(`conflict not found: ${conflictId}`);
  if (conflict.status !== 'open') return fail(`conflict ${conflictId} is ${conflict.status}, not open`);
  if (!(await userCanSeeIssue(conflict.targetId))) return fail(`you cannot see ${conflict.targetId}`);
  if (!reason) return fail('A reason is required.');
  const prior = await store.getException(conflictId);
  if (prior && !prior.approver) return fail(`an exception for ${conflictId} is already waiting for approval`);
  const expiryError = checkExpiry(expiry, today());
  if (expiryError) return fail(expiryError);
  await store.saveException({ conflictId, reason: reason.slice(0, 500), requestedBy, expiry: expiry || undefined });
  return { status: 'exception-requested', conflictId, reason, expiry: expiry || null };
}

export async function approveException(conflictId: string, approver: string) {
  const [conflict, exception] = await Promise.all([store.getConflict(conflictId), store.getException(conflictId)]);
  if (!conflict) return fail(`conflict not found: ${conflictId}`);
  if (conflict.status !== 'open') return fail(`conflict ${conflictId} is ${conflict.status}, not open`);
  if (!exception) return fail(`no exception request for ${conflictId}`);
  if (exception.approver) return fail(`the exception for ${conflictId} is already approved`);
  if (exception.expiry && exception.expiry < today()) return fail(`the exception request for ${conflictId} has already ended`);
  if (!(await canGovern(projectOf(conflict.targetId)))) return fail(NOT_ALLOWED);
  const excepted: Conflict = { ...conflict, status: 'excepted', resolvedBy: approver };
  await store.saveConflict(excepted);
  await store.saveException({ ...exception, approver });
  return { status: 'excepted', conflictId, expiry: exception.expiry ?? null };
}

export async function acceptDecision(rawId: string) {
  const id = normalizeId(rawId);
  const d = await store.getDecision(id);
  if (!d) return fail(`decision not found: ${id}`);
  if (d.status !== 'proposed') return fail(`${id} is ${d.status}; only proposed decisions can be accepted`);
  if (!(await canGovern())) return fail(NOT_ALLOWED);
  await store.setStatusOverride(id, { status: 'accepted', pageStatus: d.origin === 'app' ? undefined : d.status });
  const updated = { ...d, status: 'accepted' as const };
  await store.saveDecision(updated);
  return { decision: updated };
}

export async function supersedeDecision(input: Payload) {
  if (!(await canGovern())) return fail(NOT_ALLOWED);
  const decisionId = normalizeId(input.decisionId);
  const replacement = {
    id: normalizeId(input.replacementId),
    title: text(input.title),
    rule: text(input.rule),
    owner: text(input.owner),
  };
  if (!replacement.title || !replacement.rule || !replacement.owner) return fail('title, rule and owner are required');
  let result;
  try {
    result = supersede(await store.listDecisions(), await store.listConflicts(), decisionId, replacement);
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }
  const old = await store.getDecision(decisionId);
  await store.setStatusOverride(decisionId, { status: 'superseded', pageStatus: old?.origin === 'app' ? undefined : old?.status });
  await Promise.all([...result.decisions.map(store.saveDecision), ...result.conflicts.map(store.saveConflict)]);
  return { superseded: decisionId, replacement: replacement.id };
}

/* Rovo action handlers: (payload, context). Inputs arrive on the payload. */

interface InvocationContext {
  principal?: { accountId?: string };
}

function callerOf(payload: Payload, context?: InvocationContext): string | null {
  const fromPayload = (payload.context as { accountId?: string; userAccountId?: string } | undefined) ?? {};
  return context?.principal?.accountId ?? fromPayload.accountId ?? fromPayload.userAccountId ?? null;
}

const NO_CALLER = 'Tripwire could not identify the signed-in user, so it made no change.';

export const rovoCheck = (p: Payload) => checkPlan(text(p.description));

export const rovoListDecisions = async (p: Payload) => ({
  decisions: await decisionsWithCounts(text(p.status) || undefined),
});

/** Keeps only conflicts on issues the calling user can open. */
export async function visibleToCaller<T extends { targetType: string; targetId: string }>(conflicts: T[]): Promise<T[]> {
  const keys = [...new Set(conflicts.filter((c) => c.targetType === 'issue').map((c) => c.targetId))];
  const allowed = new Set<string>();
  await Promise.all(keys.map(async (k) => (await userCanSeeIssue(k)) && allowed.add(k)));
  return conflicts.filter((c) => c.targetType === 'issue' && allowed.has(c.targetId));
}

export async function rovoGetDecision(p: Payload) {
  const id = normalizeId(p.id);
  const decision = (await decisionsWithCounts()).find((d) => d.id === id);
  if (!decision) return fail(`decision not found: ${id}`);
  return { decision, conflicts: await visibleToCaller(await conflictsView({ decisionId: id })) };
}

export async function rovoGetConflicts(p: Payload) {
  const targetId = text(p.targetId).toUpperCase() || undefined;
  if (targetId && !(await userCanSeeIssue(targetId))) return fail(`you cannot see ${targetId}`);
  const conflicts = await conflictsView({ status: text(p.status) || undefined, targetId });
  if (!targetId) return { conflicts: await visibleToCaller(conflicts) };
  const run = await store.getCheckRun(targetId);
  return {
    issue: targetId,
    lastCheck: run ?? 'This issue has not been checked yet.',
    conflicts,
  };
}

export async function rovoRequestException(p: Payload, c?: InvocationContext) {
  const caller = callerOf(p, c);
  if (!caller) return fail(NO_CALLER);
  return requestException(text(p.conflictId), text(p.reason), text(p.expiry), caller);
}

export async function rovoApproveException(p: Payload, c?: InvocationContext) {
  const caller = callerOf(p, c);
  if (!caller) return fail(NO_CALLER);
  return approveException(text(p.conflictId), caller);
}

export const rovoConfirmDecision = (p: Payload) => acceptDecision(text(p.id));
export const rovoSupersedeDecision = (p: Payload) => supersedeDecision(p);
