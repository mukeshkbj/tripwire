import type { DecisionInput } from '../decisions/parser';

export const MACRO_KEY = 'tripwire-decision-macro';

interface AdfNode {
  type?: string;
  attrs?: {
    extensionKey?: string;
    parameters?: Record<string, unknown> & { guestParams?: Record<string, unknown> };
    localId?: string;
  };
  content?: AdfNode[];
}

const EXTENSION_TYPES = new Set(['extension', 'inlineExtension', 'bodiedExtension']);

/** Forge macros are keyed `<appId>/<envId>/static/<moduleKey>`; the bare key is accepted too. */
function isDecisionMacro(node: AdfNode): boolean {
  const key = node.attrs?.extensionKey ?? '';
  return EXTENSION_TYPES.has(node.type ?? '') && (key === MACRO_KEY || key.endsWith(`/static/${MACRO_KEY}`));
}

function walk(node: AdfNode, out: Record<string, unknown>[]): void {
  if (isDecisionMacro(node)) {
    const params = node.attrs?.parameters ?? {};
    out.push(params.guestParams ?? params);
  }
  for (const child of node.content ?? []) walk(child, out);
}

/** Decision macros that carry an explicit id. Macros without one are skipped: ids must stay stable across syncs. */
export function extractDecisionParams(adf: unknown): DecisionInput[] {
  const found: Record<string, unknown>[] = [];
  walk(adf as AdfNode, found);
  return found
    .filter((p) => typeof p.id === 'string' && p.id.trim())
    .map((p) => ({
      id: String(p.id).trim(),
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
