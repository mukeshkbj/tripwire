import type { Conflict, Decision } from './model';
import { DECISION_ID } from './parser';

export interface SupersedeResult {
  decisions: Decision[];
  conflicts: Conflict[];
}

export interface Replacement {
  id: string;
  title: string;
  rule: string;
  owner: string;
}

/**
 * Replace a decision. The replacement keeps the old decision's scope and
 * source link, so it guards the same work; open conflicts close as superseded.
 */
export function supersede(
  decisions: Decision[],
  conflicts: Conflict[],
  decisionId: string,
  replacement: Replacement
): SupersedeResult {
  const old = decisions.find((d) => d.id === decisionId);
  if (!old) throw new Error(`decision not found: ${decisionId}`);
  if (!DECISION_ID.test(replacement.id)) throw new Error(`${replacement.id || 'an empty id'} is not a valid decision id`);
  if (replacement.id === decisionId) throw new Error('the replacement needs a new id');
  if (decisions.some((d) => d.id === replacement.id)) throw new Error(`decision ${replacement.id} already exists`);
  const next: Decision = {
    ...replacement,
    status: 'accepted',
    version: 1,
    scope: old.scope,
    sourceUrl: old.sourceUrl,
    supersedes: decisionId,
    origin: 'app',
  };
  return {
    decisions: [...decisions.map((d) => (d.id === decisionId ? { ...d, status: 'superseded' as const } : d)), next],
    conflicts: conflicts.map((c) =>
      c.decisionId === decisionId && c.status === 'open' ? { ...c, status: 'superseded' as const } : c
    ),
  };
}
