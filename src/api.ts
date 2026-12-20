import api, { route } from '@forge/api';
import type { JiraIssueLike } from './normalize';

async function json<T>(res: { ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }, what: string): Promise<T> {
  if (!res.ok) throw new Error(`${what} failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

export async function fetchIssue(key: string): Promise<JiraIssueLike> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/3/issue/${key}?fields=summary,description,project,components,labels`);
  return json<JiraIssueLike>(res, `read issue ${key}`);
}

export interface DecisionPage {
  id: string;
  title: string;
  url: string;
  adf: unknown;
}

interface PageResponse {
  id: string;
  title?: string;
  body?: { atlas_doc_format?: { value?: string } };
  _links?: { base?: string; webui?: string };
}

export async function fetchPage(id: string): Promise<DecisionPage> {
  const res = await api.asApp().requestConfluence(route`/wiki/api/v2/pages/${id}?body-format=atlas_doc_format`);
  const page = await json<PageResponse>(res, `read Confluence page ${id}`);
  return {
    id,
    title: page.title ?? '',
    url: `${page._links?.base ?? ''}${page._links?.webui ?? ''}`,
    adf: JSON.parse(page.body?.atlas_doc_format?.value ?? '{}'),
  };
}

export const DECISION_LABEL = 'tripwire-decisions';

/** Pages labelled `tripwire-decisions`, so teams can add a register without configuring the app. */
export async function findLabelledPages(): Promise<string[]> {
  const cql = `label = "${DECISION_LABEL}" and type = page`;
  const res = await api.asApp().requestConfluence(route`/wiki/rest/api/content/search?cql=${cql}&limit=25`);
  const body = await json<{ results?: { id?: string }[] }>(res, 'search labelled pages');
  return (body.results ?? []).map((r) => r.id ?? '').filter(Boolean);
}

export interface Space {
  id: string;
  key: string;
  name: string;
}

export async function listSpaces(): Promise<Space[]> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces?type=global&status=current&limit=50`);
  const body = await json<{ results?: Space[] }>(res, 'list spaces');
  return (body.results ?? []).map(({ id, key, name }) => ({ id, key, name }));
}

export async function createPage(spaceId: string, title: string, adf: unknown): Promise<{ id: string; url: string }> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      spaceId,
      status: 'current',
      title,
      body: { representation: 'atlas_doc_format', value: JSON.stringify(adf) },
    }),
  });
  const page = await json<PageResponse>(res, 'create Confluence page');
  return { id: page.id, url: `${page._links?.base ?? ''}${page._links?.webui ?? ''}` };
}

/** Label a page so sync from any installation (Jira or Confluence) finds it without configuration. */
export async function labelPage(id: string): Promise<void> {
  const res = await api.asUser().requestConfluence(route`/wiki/rest/api/content/${id}/label`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify([{ prefix: 'global', name: DECISION_LABEL }]),
  });
  await json(res, `label page ${id}`);
}
