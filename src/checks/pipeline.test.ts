import { describe, expect, it } from 'vitest';
import { JUDGE_CONCURRENCY, runCheck, summarizeOutcome, VerdictLLM } from './pipeline';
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
    expect(summarizeOutcome(out).findings.map((c) => c.decision.id)).toEqual(['DEC-9']);
  });

  it('drops a hallucinated conflict through the evidence gate', async () => {
    const idx = buildScopeIndex([DEC9]);
    const out = await runCheck(
      change({ text: 'add redis client', dependencies: ['redis'] }),
      idx,
      llm({ 'DEC-9': { verdict: 'conflicts', quote: 'invented quote not in text', confidence: 'high' } })
    );
    expect(summarizeOutcome(out).findings[0].result.verdict).toBe('unclear');
  });

  it('complies verdicts are not surfaced as conflicts', async () => {
    const idx = buildScopeIndex([DEC9]);
    const out = await runCheck(
      change({ text: 'improve in-memory cache hit rate', dependencies: [] }),
      idx,
      llm({ 'DEC-9': { verdict: 'complies', quote: '', confidence: 'high' } })
    );
    expect(summarizeOutcome(out).findings).toEqual([]);
  });

  it('summarizes unavailable judgements apart from findings', async () => {
    const DEC2 = decision('DEC-2', { keywords: ['payments'] });
    const out = await runCheck(
      change({ text: 'Add a Redis cache to payments', dependencies: ['redis'] }),
      buildScopeIndex([DEC9, DEC2]),
      llm({ 'DEC-9': { verdict: 'unclear', quote: '', confidence: 'low', unavailable: true } })
    );
    const s = summarizeOutcome(out);
    expect(s.status).toBe('unavailable');
    expect(s.findings).toEqual([]);
    expect(s.unjudgedDecisionIds).toEqual(['DEC-9']);
  });

  it('reports conflicts ahead of unavailable judgements', async () => {
    const DEC2 = decision('DEC-2', { keywords: ['payments'] });
    const out = await runCheck(
      change({ text: 'Add a Redis cache to payments', dependencies: ['redis'] }),
      buildScopeIndex([DEC9, DEC2]),
      llm({
        'DEC-9': { verdict: 'conflicts', quote: 'Redis cache', confidence: 'high' },
        'DEC-2': { verdict: 'unclear', quote: '', confidence: 'low', unavailable: true },
      })
    );
    expect(summarizeOutcome(out).status).toBe('conflicts');
  });

  it('never runs more than JUDGE_CONCURRENCY judgements at once and keeps order', async () => {
    const many = Array.from({ length: 7 }, (_, i) => decision(`DEC-${i + 1}`, {}));
    let running = 0;
    let peak = 0;
    const slow: VerdictLLM = {
      judge: async () => {
        peak = Math.max(peak, ++running);
        await new Promise((r) => setTimeout(r, 5));
        running--;
        return { verdict: 'complies', quote: '', confidence: 'high' };
      },
    };
    const out = await runCheck(change({ text: 'anything' }), buildScopeIndex(many), slow);
    expect(peak).toBe(JUDGE_CONCURRENCY);
    expect(out.checks.map((c) => c.decision.id)).toEqual(many.map((d) => d.id));
  });

  it('asks the model for a shortlist when no scope key matches, and judges only known ids', async () => {
    const seen: string[] = [];
    const routed: VerdictLLM = {
      shortlist: async () => ['DEC-9', 'DEC-404'],
      judge: async (_c, d) => {
        seen.push(d.id);
        return { verdict: 'conflicts', quote: 'Valkey cluster', confidence: 'high' };
      },
    };
    const out = await runCheck(change({ text: 'Stand up a Valkey cluster for sessions' }), buildScopeIndex([DEC9]), routed);
    expect(seen).toEqual(['DEC-9']);
    expect(summarizeOutcome(out).status).toBe('conflicts');
  });

  it('stays no-applicable-decisions when the shortlist is empty', async () => {
    const routed: VerdictLLM = { shortlist: async () => [], judge: async () => ({ verdict: 'complies', quote: '', confidence: 'high' }) };
    const out = await runCheck(change({ text: 'rename a button' }), buildScopeIndex([DEC9]), routed);
    expect(out.status).toBe('no-applicable-decisions');
  });

  it('reports every decision unjudged when the shortlist call fails, so open conflicts stay open', async () => {
    const routed: VerdictLLM = { shortlist: async () => null, judge: async () => ({ verdict: 'complies', quote: '', confidence: 'high' }) };
    const summary = summarizeOutcome(await runCheck(change({ text: 'rename a button' }), buildScopeIndex([DEC9]), routed));
    expect(summary.status).toBe('unavailable');
    expect(summary.unjudgedDecisionIds).toEqual(['DEC-9']);
  });
});
