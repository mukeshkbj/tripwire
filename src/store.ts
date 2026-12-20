import { kvs as storage, WhereConditions } from '@forge/kvs';
import type { StatusOverride } from './decisions/merge';
import type { CheckRun, Conflict, Decision, ExceptionRecord } from './decisions/model';

const DECISION = 'decision:';
const CONFLICT = 'conflict:';
const EXCEPTION = 'exception:';
const CHECK = 'check:';

async function scanAll<T>(prefix: string): Promise<T[]> {
  const out: T[] = [];
  let cursor: string | undefined;
  do {
    let q = storage.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const r of page.results) out.push(r.value as T);
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

async function getOne<T>(key: string): Promise<T | null> {
  return ((await storage.get(key)) as T | undefined) ?? null;
}

export const saveDecision = (d: Decision) => storage.set(`${DECISION}${d.id}`, d);
export const deleteDecision = (id: string) => storage.delete(`${DECISION}${id}`);
export const getDecision = (id: string) => getOne<Decision>(`${DECISION}${id}`);
export const listDecisions = () => scanAll<Decision>(DECISION);

export const saveConflict = (c: Conflict) => storage.set(`${CONFLICT}${c.id}`, c);
export const getConflict = (id: string) => getOne<Conflict>(`${CONFLICT}${id}`);

export async function listConflicts(status?: Conflict['status']): Promise<Conflict[]> {
  const all = await scanAll<Conflict>(CONFLICT);
  return status ? all.filter((c) => c.status === status) : all;
}

export const saveException = (e: ExceptionRecord) => storage.set(`${EXCEPTION}${e.conflictId}`, e);
export const getException = (conflictId: string) => getOne<ExceptionRecord>(`${EXCEPTION}${conflictId}`);
export const listExceptions = () => scanAll<ExceptionRecord>(EXCEPTION);

export const saveCheckRun = (r: CheckRun) => storage.set(`${CHECK}${r.targetId}`, r);
export const getCheckRun = (targetId: string) => getOne<CheckRun>(`${CHECK}${targetId}`);

export interface SyncState {
  pageIds: string[];
  lastSyncAt?: string;
  lastError?: string;
}

export const getSyncState = async () => (await getOne<SyncState>('config:sync')) ?? { pageIds: [] };
export const saveSyncState = (s: SyncState) => storage.set('config:sync', s);

export const getStatusOverrides = async () => (await getOne<Record<string, StatusOverride>>('config:overrides')) ?? {};

export async function setStatusOverride(id: string, override: StatusOverride): Promise<void> {
  await storage.set('config:overrides', { ...(await getStatusOverrides()), [id]: override });
}
