import type { Decision, DecisionStatus } from './model';

export interface MergeResult {
  save: Decision[];
  remove: string[];
}

/**
 * Fold decisions parsed from Confluence into the stored register.
 * Status changes made in the app (confirm, supersede) win over the macro's
 * status. Page decisions that vanished from a synced page are removed;
 * decisions created in the app are kept.
 */
export function mergeIngested(
  stored: Decision[],
  ingested: Decision[],
  syncedPageIds: string[],
  overrides: Record<string, DecisionStatus>
): MergeResult {
  const prior = new Map(stored.map((d) => [d.id, d]));
  const save = ingested.map((d) => {
    const old = prior.get(d.id);
    const changed = old && (old.rule !== d.rule || old.title !== d.title);
    return {
      ...d,
      origin: 'page' as const,
      status: overrides[d.id] ?? d.status,
      version: old ? old.version + (changed ? 1 : 0) : d.version,
    };
  });
  const kept = new Set(save.map((d) => d.id));
  const synced = new Set(syncedPageIds);
  const remove = stored
    .filter((d) => d.origin !== 'app' && d.sourcePageId && synced.has(d.sourcePageId) && !kept.has(d.id))
    .map((d) => d.id);
  return { save, remove };
}
