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
  canGovern: vi.fn(async () => true),
  userCanSeeIssue: vi.fn(async (key: string) => key !== 'SEC-1'),
}));
vi.mock('./store', () => ({
  listConflicts: vi.fn(async () => [conflict('PAY-1'), conflict('SEC-1'), conflict('PAY-2')]),
  listDecisions: vi.fn(async () => [{ id: 'DEC-9', title: 'No new datastores', rule: 'r', owner: 'o', status: 'accepted' }]),
  listExceptions: vi.fn(async () => []),
  getConflict: vi.fn(async (id: string) => ({ ...conflict(id.split('-').slice(-2).join('-')), id })),
  getException: vi.fn(),
  saveConflict: vi.fn(),
  saveException: vi.fn(),
}));
vi.mock('./sync', () => ({
  currentDecisions: vi.fn(async () => [{ id: 'DEC-9', title: 'No new datastores', rule: 'r', owner: 'o', status: 'accepted' }]),
}));
vi.mock('./checkAndRecord', () => ({ checkChange: vi.fn() }));

const store = await import('./store');
const { approveException, requestException, rovoGetConflicts, rovoGetDecision } = await import('./actions');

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

describe('exception guards', () => {
  const id = 'tw-DEC-9-PAY-1';

  it('refuse a second request while one waits for approval', async () => {
    vi.mocked(store.getException).mockResolvedValueOnce({ conflictId: id, reason: 'first', requestedBy: 'a' });
    expect(await requestException(id, 'second', '', 'b')).toMatchObject({ error: expect.stringContaining('waiting for approval') });
    expect(store.saveException).not.toHaveBeenCalled();
  });

  it('refuse to approve a request that has already ended', async () => {
    vi.mocked(store.getException).mockResolvedValueOnce({ conflictId: id, reason: 'r', requestedBy: 'a', expiry: '2000-01-01' });
    expect(await approveException(id, 'boss')).toMatchObject({ error: expect.stringContaining('already ended') });
    expect(store.saveConflict).not.toHaveBeenCalled();
  });
});
