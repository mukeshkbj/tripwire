import type { Decision, DecisionStatus } from './model';

/** A status set in the app. It holds while the page still shows `pageStatus`; editing the macro's status wins. */
export interface StatusOverride {
  status: DecisionStatus;
  pageStatus?: DecisionStatus;
}

export interface MergeResult {
  save: Decision[];
  remove: string[];
  duplicates: string[];
}

/**
 * Fold decisions parsed from Confluence into the stored register.
 * Pages are read in source order and the first page to define an id wins;
 * later copies are reported as duplicates. Page decisions that vanished from
 * a synced page, or whose page is no longer a source, are removed. Decisions
 * created in the app are kept.
 */
export function mergeIngested(
  stored: Decision[],
  ingested: Decision[],
  syncedPageIds: string[],
  sourcePageIds: string[],
  overrides: Record<string, StatusOverride>
): MergeResult {
  const prior = new Map(stored.map((d) => [d.id, d]));
  const seen = new Map<string, Decision>();
  const duplicates: string[] = [];
  for (const d of ingested) {
    if (seen.has(d.id)) duplicates.push(`${d.id} (page ${d.sourcePageId})`);
    else seen.set(d.id, d);
  }
  const save = [...seen.values()].map((d) => {
    const old = prior.get(d.id);
    const changed = old && (old.rule !== d.rule || old.title !== d.title);
    const o = overrides[d.id];
    const status = o && (o.pageStatus === undefined || o.pageStatus === d.status) ? o.status : d.status;
    return { ...d, origin: 'page' as const, status, version: old ? old.version + (changed ? 1 : 0) : d.version };
  });
  const synced = new Set(syncedPageIds);
  const sources = new Set(sourcePageIds);
  const remove = stored
    .filter((d) => d.origin !== 'app' && !seen.has(d.id))
    .filter((d) => !d.sourcePageId || synced.has(d.sourcePageId) || !sources.has(d.sourcePageId))
    .map((d) => d.id);
  return { save, remove, duplicates };
}
