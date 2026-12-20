import { describe, expect, it } from 'vitest';
import { reconcileConflicts } from './reconcile';
import type { Conflict } from '../decisions/model';

const c = (decisionId: string, status: Conflict['status'] = 'open'): Conflict => ({
  id: `tw-${decisionId}-PAY-1`,
  decisionId,
  targetType: 'issue',
  targetId: 'PAY-1',
  verdict: 'conflicts',
  evidence: 'Redis cache',
  status,
});

describe('reconcileConflicts', () => {
  it('writes new findings as open', () => {
    expect(reconcileConflicts([], [c('DEC-9')])).toEqual([c('DEC-9')]);
  });

  it('resolves an open conflict the target no longer triggers', () => {
    expect(reconcileConflicts([c('DEC-9')], [])).toEqual([c('DEC-9', 'resolved')]);
  });

  it('reopens a resolved conflict when it is found again', () => {
    expect(reconcileConflicts([c('DEC-9', 'resolved')], [c('DEC-9')])).toEqual([c('DEC-9')]);
  });

  it('leaves excepted and superseded conflicts untouched', () => {
    const existing = [c('DEC-9', 'excepted'), c('DEC-2', 'superseded')];
    expect(reconcileConflicts(existing, [c('DEC-9'), c('DEC-2')])).toEqual([]);
  });

  it('keeps an open conflict when its decision could not be judged', () => {
    expect(reconcileConflicts([c('DEC-9')], [], ['DEC-9'])).toEqual([]);
  });
});
