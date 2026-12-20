import { describe, expect, it } from 'vitest';
import { buildScopeIndex, candidateDecisions } from './scopeIndex';
import type { ChangeSummary, Decision } from './model';

function decision(id: string, scope: Decision['scope'], status: Decision['status'] = 'accepted'): Decision {
  return { id, title: id, rule: `rule for ${id}`, status, owner: 'maya', version: 1, scope };
}

function change(partial: Partial<ChangeSummary>): ChangeSummary {
  return {
    targetType: 'issue',
    targetId: 'PROJ-1',
    components: [],
    labels: [],
    filePaths: [],
    dependencies: [],
    text: '',
    ...partial,
  };
}

describe('scopeIndex', () => {
  it('matches by project, component, label, and dependency', () => {
    const idx = buildScopeIndex([
      decision('DEC-1', { projects: ['PAY'] }),
      decision('DEC-2', { components: ['payments'] }),
      decision('DEC-3', { labels: ['security'] }),
      decision('DEC-4', { dependencies: ['redis'] }),
      decision('DEC-5', { projects: ['OTHER'] }),
    ]);
    expect(candidateDecisions(idx, change({ project: 'PAY' })).map((d) => d.id)).toEqual(['DEC-1']);
    expect(candidateDecisions(idx, change({ components: ['Payments'] })).map((d) => d.id)).toEqual(['DEC-2']);
    expect(candidateDecisions(idx, change({ labels: ['SECURITY'] })).map((d) => d.id)).toEqual(['DEC-3']);
    expect(candidateDecisions(idx, change({ dependencies: ['redis'] })).map((d) => d.id)).toEqual(['DEC-4']);
  });

  it('matches file globs including ** across segments', () => {
    const idx = buildScopeIndex([decision('DEC-6', { fileGlobs: ['services/payments/**', 'docs/*.md'] })]);
    expect(candidateDecisions(idx, change({ filePaths: ['services/payments/api/charge.ts'] })).map((d) => d.id)).toEqual(['DEC-6']);
    expect(candidateDecisions(idx, change({ filePaths: ['docs/adr-12.md'] })).map((d) => d.id)).toEqual(['DEC-6']);
    expect(candidateDecisions(idx, change({ filePaths: ['docs/deep/nested.md'] }))).toEqual([]);
    expect(candidateDecisions(idx, change({ filePaths: ['services/web/app.ts'] }))).toEqual([]);
  });

  it('treats ? in a glob as a literal character', () => {
    const idx = buildScopeIndex([decision('DEC-12', { fileGlobs: ['docs/what?.md'] })]);
    expect(candidateDecisions(idx, change({ filePaths: ['docs/what?.md'] })).map((d) => d.id)).toEqual(['DEC-12']);
    expect(candidateDecisions(idx, change({ filePaths: ['docs/wha.md'] }))).toEqual([]);
  });

  it('matches keywords in the change text case-insensitively', () => {
    const idx = buildScopeIndex([decision('DEC-7', { keywords: ['PII', 'datastore'] })]);
    expect(candidateDecisions(idx, change({ text: 'add a new DataStore for caching' })).map((d) => d.id)).toEqual(['DEC-7']);
    expect(candidateDecisions(idx, change({ text: 'rename a button' }))).toEqual([]);
  });

  it('excludes non-accepted decisions and dedupes multi-key hits', () => {
    const idx = buildScopeIndex([
      decision('DEC-8', { projects: ['PAY'], labels: ['pii'] }),
      decision('DEC-9', { projects: ['PAY'] }, 'superseded'),
      decision('DEC-10', { projects: ['PAY'] }, 'proposed'),
    ]);
    const hits = candidateDecisions(idx, change({ project: 'PAY', labels: ['pii'] }));
    expect(hits.map((d) => d.id)).toEqual(['DEC-8']);
  });

  it('treats scope-less decisions as global candidates', () => {
    const idx = buildScopeIndex([
      decision('DEC-11', { fileGlobs: ['services/**'] }),
      decision('DEC-12', {}),
    ]);
    const hits = candidateDecisions(idx, change({ text: 'anything' })).map((d) => d.id);
    expect(hits).toEqual(['DEC-12']);
  });

  it('matches keywords as whole words only', () => {
    const idx = buildScopeIndex([decision('DEC-2', { keywords: ['log'] })]);
    expect(candidateDecisions(idx, change({ text: 'update the product catalog' }))).toEqual([]);
    expect(candidateDecisions(idx, change({ text: 'write the payload to the log.' })).map((d) => d.id)).toEqual(['DEC-2']);
  });

  it('matches a dependency named in the change text', () => {
    const idx = buildScopeIndex([decision('DEC-4', { dependencies: ['crypto-js'] })]);
    expect(candidateDecisions(idx, change({ text: 'Encrypt tokens in the browser with crypto-js' })).map((d) => d.id)).toEqual(['DEC-4']);
  });
});
