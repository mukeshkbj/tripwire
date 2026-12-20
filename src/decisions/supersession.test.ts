import { describe, expect, it } from 'vitest';
import { supersede } from './supersession';
import type { Conflict, Decision } from './model';

const dec = (id: string, status: Decision['status'] = 'accepted'): Decision => ({
  id, title: id, rule: 'r', status, owner: 'maya', version: 1, scope: {},
});

const conflict = (id: string, decisionId: string, status: Conflict['status']): Conflict => ({
  id, decisionId, targetType: 'issue', targetId: 'PROJ-1', verdict: 'conflicts', evidence: 'q', status,
});

describe('supersede', () => {
  it('marks the old decision superseded and links the replacement', () => {
    const { decisions } = supersede([dec('DEC-9')], [], 'DEC-9', dec('DEC-14'));
    expect(decisions.find((d) => d.id === 'DEC-9')!.status).toBe('superseded');
    expect(decisions.find((d) => d.id === 'DEC-14')!.supersedes).toBe('DEC-9');
  });

  it('closes open and changed conflicts, leaves excepted ones untouched', () => {
    const conflicts = [
      conflict('C1', 'DEC-9', 'open'),
      conflict('C2', 'DEC-9', 'changed'),
      conflict('C3', 'DEC-9', 'excepted'),
      conflict('C4', 'DEC-1', 'open'),
    ];
    const { conflicts: out } = supersede([dec('DEC-1'), dec('DEC-9')], conflicts, 'DEC-9', dec('DEC-14'));
    expect(out.find((c) => c.id === 'C1')!.status).toBe('superseded');
    expect(out.find((c) => c.id === 'C2')!.status).toBe('superseded');
    expect(out.find((c) => c.id === 'C3')!.status).toBe('excepted');
    expect(out.find((c) => c.id === 'C4')!.status).toBe('open');
  });
});
