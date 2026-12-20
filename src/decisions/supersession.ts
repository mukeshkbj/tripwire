import type { Conflict, Decision } from './model';

export interface SupersedeResult {
  decisions: Decision[];
  conflicts: Conflict[];
}

export function supersede(
  decisions: Decision[],
  conflicts: Conflict[],
  decisionId: string,
  replacement: Decision
): SupersedeResult {
  const outDecisions = decisions.map((d) =>
    d.id === decisionId ? { ...d, status: 'superseded' as const } : d
  );
  if (!outDecisions.some((d) => d.id === replacement.id)) {
    outDecisions.push({ ...replacement, supersedes: decisionId });
  }
  const outConflicts = conflicts.map((c) =>
    c.decisionId === decisionId && (c.status === 'open' || c.status === 'changed')
      ? { ...c, status: 'superseded' as const }
      : c
  );
  return { decisions: outDecisions, conflicts: outConflicts };
}
