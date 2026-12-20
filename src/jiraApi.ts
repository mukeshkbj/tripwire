import api, { route } from '@forge/api';
import type { JiraIssueLike, PullRequestLike } from './normalize';

export async function fetchIssue(key: string): Promise<JiraIssueLike> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/3/issue/${key}?fields=summary,description,project,components,labels`);
  return (await res.json()) as JiraIssueLike;
}

export async function fetchPageBody(id: string): Promise<{ title: string; adf: unknown }> {
  const res = await api
    .asApp()
    .requestConfluence(route`/wiki/api/v2/pages/${id}?body-format=atlas_doc_format`);
  const body = (await res.json()) as { title?: string; body?: { atlas_doc_format?: { value?: string } } };
  return { title: body.title ?? '', adf: JSON.parse(body.body?.atlas_doc_format?.value ?? '{}') };
}

const DECISION_PAGE_TITLE = 'Tripwire decision register';

export async function discoverDecisionPages(): Promise<string[]> {
  const res = await api
    .asApp()
    .requestConfluence(route`/wiki/api/v2/pages?title=${DECISION_PAGE_TITLE}&limit=50`);
  const body = (await res.json()) as { results?: { id?: string }[] };
  const ids = (body.results ?? []).map((r) => r.id ?? '').filter(Boolean);
  console.log(`tripwire: decision page search status=${res.status} ids=${ids.join(',') || 'none'}`);
  return ids;
}

export async function fetchPullRequest(workspace: string, repo: string, id: string): Promise<PullRequestLike> {
  const res = await api
    .asApp()
    .requestBitbucket(route`/2.0/repositories/${workspace}/${repo}/pullrequests/${id}`);
  const pr = (await res.json()) as PullRequestLike;
  const stat = await api
    .asApp()
    .requestBitbucket(route`/2.0/repositories/${workspace}/${repo}/pullrequests/${id}/diffstat`);
  const statBody = (await stat.json()) as { values?: { new?: { path?: string } }[] };
  pr.filePaths = (statBody.values ?? []).map((v) => v.new?.path ?? '').filter(Boolean);
  return pr;
}
