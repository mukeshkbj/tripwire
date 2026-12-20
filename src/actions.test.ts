import { describe, expect, it, vi } from 'vitest';

const conflict = (targetId: string, decisionId = 'DEC-9') => ({
  id: `tw-${decisionId}-${targetId}`,
  decisionId,
  targetType: 'issue',
  targetId,
  verdict: 'conflicts',
  evidence: 'Redis cache',
  status: 'open',
});

vi.mock('./api', () => ({
  canGovern: vi.fn(),
  userCanSeeIssue: vi.fn(async (key: string) => key !== 'SEC-1'),
}));
vi.mock('./store', () => ({
  listConflicts: vi.fn(async () => [conflict('PAY-1'), conflict('SEC-1'), conflict('PAY-2')]),
  listDecisions: vi.fn(async () => [{ id: 'DEC-9', title: 'No new datastores', rule: 'r', owner: 'o', status: 'accepted' }]),
  listExceptions: vi.fn(async () => []),
}));
vi.mock('./sync', () => ({
  currentDecisions: vi.fn(async () => [{ id: 'DEC-9', title: 'No new datastores', rule: 'r', owner: 'o', status: 'accepted' }]),
}));
vi.mock('./checkAndRecord', () => ({ checkChange: vi.fn() }));

const { rovoGetConflicts, rovoGetDecision } = await import('./actions');

describe('Rovo conflict reads', () => {
  it('list only conflicts on issues the caller can open', async () => {
    const res = (await rovoGetConflicts({})) as { conflicts: { targetId: string }[] };
    expect(res.conflicts.map((c) => c.targetId)).toEqual(['PAY-1', 'PAY-2']);
  });

  it('hide conflicts on unseen issues from a decision lookup', async () => {
    const res = (await rovoGetDecision({ id: 'dec-9' })) as { conflicts: { targetId: string }[] };
    expect(res.conflicts.map((c) => c.targetId)).toEqual(['PAY-1', 'PAY-2']);
  });
});
