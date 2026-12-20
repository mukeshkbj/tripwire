import { checkAndRecord } from './checkAndRecord';
import { parseDecision } from './decisions/parser';
import { supersede } from './decisions/supersession';
import { summarizeAgentCall } from './normalize';
import { writeConflictObject, writeDecisionObject } from './graph';
import { getConnectionId } from './checkAndRecord';
import * as store from './store';

interface Payload {
  [k: string]: unknown;
}

export async function checkAgainstDecisions(payload: Payload) {
  const description = String(payload.description ?? '');
  if (!description) return { error: 'description is required' };
  const conflicts = await checkAndRecord(summarizeAgentCall(String(payload.callId ?? 'agent-call'), description));
  const decisions = await store.listDecisions();
  return {
    verdict: conflicts.some((c) => c.verdict === 'conflicts') ? 'conflicts' : 'clear',
    conflicts: conflicts.map((c) => ({
      conflictId: c.id,
      decisionId: c.decisionId,
      decision: decisions.find((d) => d.id === c.decisionId)?.title ?? c.decisionTitle,
      rule: decisions.find((d) => d.id === c.decisionId)?.rule ?? '',
      evidence: c.evidence,
      owner: c.decisionOwner,
      link: c.sourceUrl ?? null,
    })),
  };
}

export async function listDecisions(payload: Payload) {
  const status = String(payload.status ?? '');
  const decisions = await store.listDecisions();
  const filtered = status ? decisions.filter((d) => d.status === status) : decisions;
  return { decisions: filtered };
}

export async function getDecision(payload: Payload) {
  const id = String(payload.id ?? '');
  const d = await store.getDecision(id);
  if (!d) return { error: `decision not found: ${id}` };
  const conflicts = (await store.listConflicts('open')).filter((c) => c.decisionId === id);
  return { decision: d, openConflicts: conflicts.length };
}

export async function confirmDecision(payload: Payload) {
  const id = String(payload.id ?? '');
  const d = await store.getDecision(id);
  if (!d) return { error: `decision not found: ${id}` };
  const confirmed = { ...d, status: 'accepted' as const };
  await store.saveDecision(confirmed);
  const connectionId = await getConnectionId();
  if (connectionId) await writeDecisionObject(confirmed);
  return { decision: confirmed };
}

export async function requestException(payload: Payload) {
  const conflictId = String(payload.conflictId ?? '');
  const conflict = (await store.listConflicts()).find((c) => c.id === conflictId);
  if (!conflict) return { error: `conflict not found: ${conflictId}` };
  await store.saveException({
    conflictId,
    approver: '',
    reason: String(payload.reason ?? ''),
    expiry: payload.expiry ? String(payload.expiry) : undefined,
  });
  return { status: 'exception-requested', conflictId };
}

export async function approveException(payload: Payload) {
  const conflictId = String(payload.conflictId ?? '');
  const approver = String(payload.approver ?? '');
  if (!approver) return { error: 'approver is required' };
  const exception = await store.getException(conflictId);
  if (!exception) return { error: `no exception request for: ${conflictId}` };
  await store.saveException({ ...exception, approver });
  const conflict = (await store.listConflicts()).find((c) => c.id === conflictId);
  if (conflict) await store.saveConflict({ ...conflict, status: 'excepted', resolvedBy: approver });
  return { status: 'excepted', conflictId };
}

export async function supersedeDecision(payload: Payload) {
  const decisionId = String(payload.decisionId ?? '');
  const decisions = await store.listDecisions();
  const conflicts = await store.listConflicts();
  const replacement = parseDecision({
    id: String(payload.replacementId ?? ''),
    title: payload.title,
    rule: payload.rule,
    owner: payload.owner,
    status: 'accepted',
  });
  const result = supersede(decisions, conflicts, decisionId, replacement);
  for (const d of result.decisions) await store.saveDecision(d);
  for (const c of result.conflicts) await store.saveConflict(c);
  const connectionId = await getConnectionId();
  if (connectionId) {
    await writeDecisionObject(replacement);
    for (const c of result.conflicts.filter((c) => c.decisionId === decisionId)) {
      await writeConflictObject(c);
    }
  }
  return { superseded: decisionId, replacement: replacement.id };
}

export async function getConflicts(payload: Payload) {
  const status = payload.status as Parameters<typeof store.listConflicts>[0];
  const conflicts = await store.listConflicts(status ?? 'open');
  const targetId = payload.targetId ? String(payload.targetId) : null;
  return { conflicts: targetId ? conflicts.filter((c) => c.targetId === targetId) : conflicts };
}
