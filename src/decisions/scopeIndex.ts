import type { ChangeSummary, Decision, Scope } from './model';

function globToRegExp(glob: string): RegExp {
  const parts = glob.split('**');
  const escaped = parts.map((p) =>
    p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')
  );
  return new RegExp(`^${escaped.join('.*')}$`);
}

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export interface ScopeIndex {
  byKey: Map<string, Decision[]>;
  globs: { re: RegExp; decision: Decision }[];
  keywords: { word: string; decision: Decision }[];
  global: Decision[];
}

export function isActive(d: Decision): boolean {
  return d.status === 'accepted';
}

function indexKey(kind: string, value: string): string {
  return `${kind}:${norm(value)}`;
}

export function buildScopeIndex(decisions: Decision[]): ScopeIndex {
  const idx: ScopeIndex = { byKey: new Map(), globs: [], keywords: [], global: [] };
  const push = (kind: string, value: string, d: Decision) => {
    const k = indexKey(kind, value);
    const list = idx.byKey.get(k) ?? [];
    list.push(d);
    idx.byKey.set(k, list);
  };
  for (const d of decisions) {
    if (!isActive(d)) continue;
    const s: Scope = d.scope ?? {};
    for (const v of s.projects ?? []) push('project', v, d);
    for (const v of s.components ?? []) push('component', v, d);
    for (const v of s.labels ?? []) push('label', v, d);
    for (const v of s.dependencies ?? []) push('dependency', v, d);
    for (const g of s.fileGlobs ?? []) idx.globs.push({ re: globToRegExp(g), decision: d });
    for (const w of s.keywords ?? []) idx.keywords.push({ word: norm(w), decision: d });
    const scoped = Object.values(s).some((v) => (v?.length ?? 0) > 0);
    if (!scoped) idx.global.push(d);
  }
  return idx;
}

export function candidateDecisions(idx: ScopeIndex, change: ChangeSummary): Decision[] {
  const hits = new Map<string, Decision>();
  const add = (d: Decision) => hits.set(d.id, d);
  const lookup = (kind: string, values: string[] | undefined) => {
    for (const v of values ?? []) {
      for (const d of idx.byKey.get(indexKey(kind, v)) ?? []) add(d);
    }
  };
  if (change.project) lookup('project', [change.project]);
  lookup('component', change.components);
  lookup('label', change.labels);
  lookup('dependency', change.dependencies);
  for (const { re, decision } of idx.globs) {
    if (change.filePaths.some((p) => re.test(p))) add(decision);
  }
  const text = change.text.toLowerCase();
  for (const { word, decision } of idx.keywords) {
    if (word && text.includes(word)) add(decision);
  }
  for (const d of idx.global) add(d);
  return [...hits.values()];
}
