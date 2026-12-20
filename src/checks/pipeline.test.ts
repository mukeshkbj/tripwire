import { describe, expect, it } from 'vitest';
import { conflictsOf, runCheck, VerdictLLM } from './pipeline';
import { buildScopeIndex } from '../decisions/scopeIndex';
import type { ChangeSummary, Decision, VerdictResult } from '../decisions/model';

function decision(id: string, scope: Decision['scope']): Decision {
  return { id, title: id, rule: `rule ${id}`, status: 'accepted', owner: 'maya', version: 1, scope };
}

function change(partial: Partial<ChangeSummary>): ChangeSummary {
  return {
    targetType: 'agent-call',
    targetId: 'agent-1',
    components: [],
    labels: [],
    filePaths: [],
    dependencies: [],
    text: '',
    ...partial,
  };
}

const llm = (verdicts: Record<string, VerdictResult>): VerdictLLM => ({
  judge: async (_c, d) => verdicts[d.id] ?? { verdict: 'complies', quote: '', confidence: 'high' },
});

const DEC9 = decision('DEC-9', { dependencies: ['redis'], keywords: ['datastore', 'cache'] });

describe('pipeline', () => {
  it('short-circuits when no decisions apply', async () => {
    const out = await runCheck(change({ text: 'rename a button' }), buildScopeIndex([DEC9]), llm({}));
    expect(out.status).toBe('no-applicable-decisions');
    expect(out.checks).toEqual([]);
  });

  it('the demo scenario: adding redis conflicts with DEC-9', async () => {
    const idx = buildScopeIndex([DEC9]);
    const out = await runCheck(
      change({ text: 'Add a Redis cache to the payments service', dependencies: ['redis'] }),
      idx,
      llm({ 'DEC-9': { verdict: 'conflicts', quote: 'Redis cache', confidence: 'high' } })
    );
    expect(out.status).toBe('checked');
    expect(conflictsOf(out).map((c) => c.decision.id)).toEqual(['DEC-9']);
  });

  it('drops a hallucinated conflict through the evidence gate', async () => {
    const idx = buildScopeIndex([DEC9]);
    const out = await runCheck(
      change({ text: 'add redis client', dependencies: ['redis'] }),
      idx,
      llm({ 'DEC-9': { verdict: 'conflicts', quote: 'invented quote not in text', confidence: 'high' } })
    );
    expect(conflictsOf(out)[0].result.verdict).toBe('unclear');
  });

  it('complies verdicts are not surfaced as conflicts', async () => {
    const idx = buildScopeIndex([DEC9]);
    const out = await runCheck(
      change({ text: 'improve in-memory cache hit rate', dependencies: [] }),
      idx,
      llm({ 'DEC-9': { verdict: 'complies', quote: '', confidence: 'high' } })
    );
    expect(conflictsOf(out)).toEqual([]);
  });
});
