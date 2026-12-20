import type { ChangeSummary, TargetType } from './decisions/model';

export interface JiraIssueLike {
  key: string;
  fields?: {
    project?: { key?: string };
    components?: { name: string }[];
    labels?: string[];
    summary?: string;
    description?: unknown;
  };
}

export function adfText(node: unknown): string {
  if (node == null || typeof node !== 'object') return '';
  const n = node as { text?: string; content?: unknown[] };
  return [n.text ?? '', ...(n.content ?? []).map(adfText)].join(' ').trim();
}

export function summarizeIssue(issue: JiraIssueLike): ChangeSummary {
  const f = issue.fields ?? {};
  return {
    targetType: 'issue',
    targetId: issue.key,
    project: f.project?.key,
    components: (f.components ?? []).map((c) => c.name),
    labels: f.labels ?? [],
    filePaths: [],
    dependencies: [],
    text: [f.summary ?? '', adfText(f.description)].filter(Boolean).join('\n'),
  };
}

export interface PullRequestLike {
  id: string | number;
  title?: string;
  description?: string;
  source?: { branch?: { name?: string } };
  destination?: { repository?: { full_name?: string } };
  filePaths?: string[];
  dependencies?: string[];
}

export function summarizePullRequest(pr: PullRequestLike): ChangeSummary {
  return {
    targetType: 'pr',
    targetId: String(pr.id),
    components: [],
    labels: [],
    filePaths: pr.filePaths ?? [],
    dependencies: pr.dependencies ?? [],
    text: [pr.title ?? '', pr.description ?? '', pr.source?.branch?.name ?? '']
      .filter(Boolean)
      .join('\n'),
  };
}

export function summarizePage(pageId: string, title: string, bodyText: string): ChangeSummary {
  return {
    targetType: 'page',
    targetId: pageId,
    components: [],
    labels: [],
    filePaths: [],
    dependencies: [],
    text: [title, bodyText].filter(Boolean).join('\n'),
  };
}

export function summarizeAgentCall(callId: string, description: string): ChangeSummary {
  return {
    targetType: 'agent-call' as TargetType,
    targetId: callId,
    components: [],
    labels: [],
    filePaths: [],
    dependencies: [],
    text: description,
  };
}
