import { describe, expect, it } from 'vitest';
import { supersede } from './supersession';
import type { Conflict, Decision } from './model';

const dec = (id: string, extra: Partial<Decision> = {}): Decision => ({
  id, title: id, rule: 'r', status: 'accepted', owner: 'maya', version: 1, scope: {}, ...extra,
});
const next = { id: 'DEC-14', title: 'Redis allowed for caches', rule: 'r2', owner: 'maya' };

const conflict = (id: string, decisionId: string, status: Conflict['status']): Conflict => ({
  id, decisionId, targetType: 'issue', targetId: 'PROJ-1', verdict: 'conflicts', evidence: 'q', status,
});

describe('supersede', () => {
  it('marks the old decision superseded and adds an accepted replacement with the same scope', () => {
    const old = dec('DEC-9', { scope: { dependencies: ['redis'] }, sourceUrl: 'https://x/wiki/p' });
    const { decisions } = supersede([old], [], 'DEC-9', next);
    expect(decisions.find((d) => d.id === 'DEC-9')!.status).toBe('superseded');
    expect(decisions.find((d) => d.id === 'DEC-14')).toMatchObject({
      status: 'accepted', supersedes: 'DEC-9', scope: { dependencies: ['redis'] }, sourceUrl: 'https://x/wiki/p', origin: 'app',
    });
  });

  it('closes open conflicts and leaves the rest untouched', () => {
    const conflicts = [
      conflict('C1', 'DEC-9', 'open'),
      conflict('C2', 'DEC-9', 'resolved'),
      conflict('C3', 'DEC-9', 'excepted'),
      conflict('C4', 'DEC-1', 'open'),
    ];
    const { conflicts: out } = supersede([dec('DEC-1'), dec('DEC-9')], conflicts, 'DEC-9', next);
    expect(out.map((c) => c.status)).toEqual(['superseded', 'resolved', 'excepted', 'open']);
  });

  it('rejects a missing decision, a reused id and an existing id', () => {
    expect(() => supersede([dec('DEC-9')], [], 'DEC-1', next)).toThrow('not found');
    expect(() => supersede([dec('DEC-9')], [], 'DEC-9', { ...next, id: 'DEC-9' })).toThrow('new id');
    expect(() => supersede([dec('DEC-9'), dec('DEC-14')], [], 'DEC-9', next)).toThrow('already exists');
    expect(() => supersede([dec('DEC-9')], [], 'DEC-9', { ...next, id: 'dec 14; drop' })).toThrow('not a valid decision id');
  });
});
