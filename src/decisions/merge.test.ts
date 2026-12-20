import { describe, expect, it } from 'vitest';
import { mergeIngested } from './merge';
import type { Decision } from './model';

const d = (id: string, extra: Partial<Decision> = {}): Decision => ({
  id, title: id, rule: `rule ${id}`, status: 'proposed', owner: 'maya', version: 1, scope: {}, sourcePageId: 'P1', ...extra,
});

describe('mergeIngested', () => {
  it('applies status overrides made in the app', () => {
    const { save } = mergeIngested([], [d('DEC-1')], ['P1'], { 'DEC-1': 'accepted' });
    expect(save[0].status).toBe('accepted');
    expect(save[0].origin).toBe('page');
  });

  it('bumps the version when the rule text changes', () => {
    const { save } = mergeIngested([d('DEC-1', { version: 2 })], [d('DEC-1', { rule: 'new rule' })], ['P1'], {});
    expect(save[0].version).toBe(3);
  });

  it('removes page decisions that vanished from a synced page only', () => {
    const stored = [d('DEC-1'), d('DEC-2'), d('DEC-3', { sourcePageId: 'P2' }), d('DEC-4', { origin: 'app' })];
    const { remove } = mergeIngested(stored, [d('DEC-1')], ['P1'], {});
    expect(remove).toEqual(['DEC-2']);
  });
});
