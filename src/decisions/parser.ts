import type { Decision, Scope } from './model';

const STATUSES = new Set(['proposed', 'accepted', 'superseded', 'deprecated']);

/** Macro config stores select fields as { label, value }; everything else as plain values. */
function plain(value: unknown): unknown {
  return value && typeof value === 'object' && !Array.isArray(value) && 'value' in value
    ? (value as { value: unknown }).value
    : value;
}

function list(raw: unknown): string[] {
  const value = plain(raw);
  if (value == null) return [];
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  return String(value).split(',').map((s) => s.trim()).filter(Boolean);
}

function str(raw: unknown): string | undefined {
  const value = plain(raw);
  const s = value == null ? '' : String(value).trim();
  return s || undefined;
}

export interface DecisionInput {
  id: string;
  title?: unknown;
  rule?: unknown;
  rationale?: unknown;
  status?: unknown;
  owner?: unknown;
  sourcePageId?: unknown;
  sourceUrl?: unknown;
  supersedes?: unknown;
  reviewDate?: unknown;
  version?: unknown;
  projects?: unknown;
  components?: unknown;
  labels?: unknown;
  fileGlobs?: unknown;
  dependencies?: unknown;
  keywords?: unknown;
}

/** Ids become storage keys and appear in URLs and prompts: letters, digits, dot, dash, underscore. */
export const DECISION_ID = /^[A-Z][A-Z0-9._-]{0,63}$/;

export function normalizeId(raw: unknown): string {
  return String(plain(raw) ?? '').trim().toUpperCase();
}

export function parseDecision(input: DecisionInput): Decision {
  const id = normalizeId(input.id);
  if (!DECISION_ID.test(id)) throw new Error(`invalid decision id: "${id}" (use letters, digits and dashes, like DEC-11)`);
  const title = str(input.title);
  const rule = str(input.rule);
  const owner = str(input.owner);
  if (!title) throw new Error('decision title is required');
  if (!rule) throw new Error('decision rule is required');
  if (!owner) throw new Error('decision owner is required');
  const status = str(input.status) ?? 'proposed';
  if (!STATUSES.has(status)) throw new Error(`invalid status: ${status}`);
  const scope: Scope = {
    projects: list(input.projects),
    components: list(input.components),
    labels: list(input.labels),
    fileGlobs: list(input.fileGlobs),
    dependencies: list(input.dependencies),
    keywords: list(input.keywords),
  };
  return {
    id,
    title,
    rule,
    rationale: str(input.rationale),
    status: status as Decision['status'],
    owner,
    sourcePageId: str(input.sourcePageId),
    sourceUrl: str(input.sourceUrl),
    supersedes: str(input.supersedes),
    reviewDate: str(input.reviewDate),
    version: typeof input.version === 'number' ? input.version : 1,
    scope,
  };
}
