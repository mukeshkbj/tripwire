import { describe, expect, it } from 'vitest';
import { mergeIngested } from './merge';
import type { Decision } from './model';

const d = (id: string, extra: Partial<Decision> = {}): Decision => ({
  id, title: id, rule: `rule ${id}`, status: 'proposed', owner: 'maya', version: 1, scope: {}, sourcePageId: 'P1', ...extra,
});

describe('mergeIngested', () => {
  it('applies a status set in the app while the page status is unchanged', () => {
    const { save } = mergeIngested([], [d('DEC-1')], ['P1'], ['P1'], { 'DEC-1': { status: 'accepted', pageStatus: 'proposed' } });
    expect(save[0]).toMatchObject({ status: 'accepted', origin: 'page' });
  });

  it('lets an edited macro status win over an older app override', () => {
    const { save } = mergeIngested([], [d('DEC-1', { status: 'deprecated' })], ['P1'], ['P1'], {
      'DEC-1': { status: 'accepted', pageStatus: 'proposed' },
    });
    expect(save[0].status).toBe('deprecated');
  });

  it('bumps the version when the rule text changes', () => {
    const { save } = mergeIngested([d('DEC-1', { version: 2 })], [d('DEC-1', { rule: 'new rule' })], ['P1'], ['P1'], {});
    expect(save[0].version).toBe(3);
  });

  it('keeps the first page to define an id and reports the copy', () => {
    const { save, duplicates } = mergeIngested([], [d('DEC-9'), d('DEC-9', { sourcePageId: 'P2', rule: 'rogue' })], ['P1', 'P2'], ['P1', 'P2'], {});
    expect(save).toHaveLength(1);
    expect(save[0].rule).toBe('rule DEC-9');
    expect(duplicates).toEqual(['DEC-9 (page P2)']);
  });

  it('removes decisions that vanished from a synced page or whose page was disconnected', () => {
    const stored = [d('DEC-1'), d('DEC-2'), d('DEC-3', { sourcePageId: 'P2' }), d('DEC-4', { sourcePageId: 'P3' }), d('DEC-5', { origin: 'app' })];
    const { remove } = mergeIngested(stored, [d('DEC-1')], ['P1'], ['P1', 'P2'], {});
    expect(remove).toEqual(['DEC-2', 'DEC-4']);
  });
});
