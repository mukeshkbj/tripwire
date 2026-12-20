import type { DecisionInput } from '../decisions/parser';

interface AdfNode {
  type?: string;
  attrs?: {
    extensionKey?: string;
    parameters?: Record<string, unknown>;
    localId?: string;
  };
  content?: AdfNode[];
}

function walk(node: AdfNode, out: { p: Record<string, unknown>; localId?: string }[]): void {
  if (node.type === 'extension' && node.attrs?.extensionKey === 'tripwire-decision-macro') {
    out.push({ p: node.attrs.parameters ?? {}, localId: node.attrs.localId });
  }
  for (const child of node.content ?? []) walk(child, out);
}

export function extractDecisionParams(adf: unknown): DecisionInput[] {
  const found: { p: Record<string, unknown>; localId?: string }[] = [];
  walk(adf as AdfNode, found);
  return found.map(({ p, localId }, i) => ({
    id: String(p.id ?? localId ?? `DEC-${i + 1}`),
    title: p.title,
    rule: p.rule,
    rationale: p.rationale,
    status: p.status,
    owner: p.owner,
    supersedes: p.supersedes,
    reviewDate: p.reviewDate,
    projects: p.projects,
    components: p.components,
    labels: p.labels,
    fileGlobs: p.fileGlobs,
    dependencies: p.dependencies,
    keywords: p.keywords,
  }));
}
