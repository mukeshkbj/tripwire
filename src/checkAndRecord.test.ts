import { describe, expect, it, vi } from 'vitest';

vi.mock('./api', () => ({ commentOnIssue: vi.fn() }));
vi.mock('./store', () => ({}));
vi.mock('./sync', () => ({}));
vi.mock('./forgeLlm', () => ({ forgeLlm: {} }));

const { conflictComment } = await import('./checkAndRecord');

describe('conflictComment', () => {
  it('cites the decision, rule, evidence and link, and says it never blocks', () => {
    const lines = conflictComment({
      decisionId: 'DEC-9',
      title: 'No new datastores',
      rule: 'Platform reviews new datastores.',
      owner: 'Maya',
      link: 'https://x/wiki/p',
      verdict: 'conflicts',
      evidence: 'Redis cache',
      why: null,
    });
    expect(lines[0]).toContain('DEC-9 "No new datastores" (owner: Maya)');
    expect(lines).toContain('Evidence in this issue: "Redis cache"');
    expect(lines).toContain('Decision: https://x/wiki/p');
    expect(lines.at(-1)).toContain('never blocks');
  });
});
