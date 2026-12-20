import { startsWith, storage } from '@forge/api';
import type { Conflict, Decision, ExceptionRecord } from './decisions/model';

const DECISION_PREFIX = 'decision:';
const CONFLICT_PREFIX = 'conflict:';
const EXCEPTION_PREFIX = 'exception:';
const COUNTER_KEY = 'counter:decision';

async function scanAll<T>(prefix: string): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  do {
    let q = storage.query().where('key', startsWith(prefix));
    if (cursor) q = q.cursor(cursor);
    const page = await q.limit(100).getMany();
    for (const r of page.results) out.push(r.value as T);
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

export async function saveDecision(d: Decision): Promise<void> {
  await storage.set(`${DECISION_PREFIX}${d.id}`, d);
}

export async function getDecision(id: string): Promise<Decision | null> {
  return ((await storage.get(`${DECISION_PREFIX}${id}`)) as Decision) ?? null;
}

export async function listDecisions(): Promise<Decision[]> {
  return scanAll<Decision>(DECISION_PREFIX);
}

export async function nextDecisionId(): Promise<string> {
  const n = ((await storage.get(COUNTER_KEY)) as number | undefined) ?? 0;
  await storage.set(COUNTER_KEY, n + 1);
  return `DEC-${n + 1}`;
}

export async function saveConflict(c: Conflict): Promise<void> {
  await storage.set(`${CONFLICT_PREFIX}${c.id}`, c);
}

export async function findConflict(decisionId: string, targetId: string): Promise<Conflict | null> {
  const all = await scanAll<Conflict>(CONFLICT_PREFIX);
  return all.find((c) => c.decisionId === decisionId && c.targetId === targetId) ?? null;
}

export async function listConflicts(status?: Conflict['status']): Promise<Conflict[]> {
  const all = await scanAll<Conflict>(CONFLICT_PREFIX);
  return status ? all.filter((c) => c.status === status) : all;
}

export async function saveException(e: ExceptionRecord): Promise<void> {
  await storage.set(`${EXCEPTION_PREFIX}${e.conflictId}`, e);
}

export async function getException(conflictId: string): Promise<ExceptionRecord | null> {
  return ((await storage.get(`${EXCEPTION_PREFIX}${conflictId}`)) as ExceptionRecord) ?? null;
}

export async function getConfig(key: string): Promise<string | null> {
  return ((await storage.get(`config:${key}`)) as string | undefined) ?? null;
}

export async function setConfig(key: string, value: string): Promise<void> {
  await storage.set(`config:${key}`, value);
}
