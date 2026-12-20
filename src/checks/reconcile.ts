import type { Conflict } from '../decisions/model';

const STICKY = new Set<Conflict['status']>(['excepted', 'superseded']);

/**
 * Conflict records to write after re-checking one target.
 * Excepted and superseded records stay as they are. Open records whose
 * decision no longer flags the target become resolved, unless that decision
 * could not be judged this run.
 */
export function reconcileConflicts(
  existing: Conflict[],
  findings: Conflict[],
  unjudgedDecisionIds: string[] = []
): Conflict[] {
  const byId = new Map(existing.map((c) => [c.id, c]));
  const found = new Set(findings.map((c) => c.id));
  const unjudged = new Set(unjudgedDecisionIds);
  const writes: Conflict[] = [];
  for (const f of findings) {
    const prior = byId.get(f.id);
    if (prior && STICKY.has(prior.status)) continue;
    writes.push({ ...f, status: 'open' });
  }
  for (const c of existing) {
    if (c.status === 'open' && !found.has(c.id) && !unjudged.has(c.decisionId)) {
      writes.push({ ...c, status: 'resolved' });
    }
  }
  return writes;
}
