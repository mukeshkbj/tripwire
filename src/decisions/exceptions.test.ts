import { describe, expect, it } from 'vitest';
import { checkExpiry, reopenExpired } from './exceptions';
import type { Conflict, ExceptionRecord } from './model';

const conflict = (id: string, status: Conflict['status']): Conflict => ({
  id, decisionId: 'DEC-9', targetType: 'issue', targetId: 'PAY-1', verdict: 'conflicts', evidence: 'q', status,
});
const exception = (conflictId: string, expiry?: string, approver = 'maya'): ExceptionRecord => ({
  conflictId, reason: 'spike', requestedBy: 'dev', approver, expiry,
});

describe('reopenExpired', () => {
  it('reopens an excepted conflict after its expiry date', () => {
    const out = reopenExpired([conflict('C1', 'excepted')], [exception('C1', '2026-12-01')], '2026-12-20');
    expect(out).toEqual([{ ...conflict('C1', 'open'), resolvedBy: undefined }]);
  });

  it('keeps exceptions that expire today or later, or never', () => {
    const conflicts = [conflict('C1', 'excepted'), conflict('C2', 'excepted')];
    const out = reopenExpired(conflicts, [exception('C1', '2026-12-20'), exception('C2')], '2026-12-20');
    expect(out).toEqual([]);
  });

  it('ignores requests that were never approved', () => {
    const out = reopenExpired([conflict('C1', 'excepted')], [exception('C1', '2026-01-01', '')], '2026-12-20');
    expect(out).toEqual([]);
  });
});

describe('checkExpiry', () => {
  it('accepts an empty value and real future dates', () => {
    expect(checkExpiry('', '2026-12-20')).toBeNull();
    expect(checkExpiry('2026-12-20', '2026-12-20')).toBeNull();
  });

  it('rejects impossible and past dates', () => {
    expect(checkExpiry('2027-13-45', '2026-12-20')).toMatch('like');
    expect(checkExpiry('2027-02-30', '2026-12-20')).toMatch('like');
    expect(checkExpiry('2026-12-01', '2026-12-20')).toMatch('past');
  });
});
