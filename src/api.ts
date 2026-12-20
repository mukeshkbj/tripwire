import api, { route } from '@forge/api';
import type { JiraIssueLike } from './normalize';

async function json<T>(res: { ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }, what: string): Promise<T> {
  if (!res.ok) throw new Error(`${what} failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}

/** The issue, or null when it was deleted. */
export async function fetchIssue(key: string): Promise<JiraIssueLike | null> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/3/issue/${key}?fields=summary,description,project,components,labels`);
  if (res.status === 404) return null;
  return json<JiraIssueLike>(res, `read issue ${key}`);
}

/**
 * True when the calling user is a Jira admin, or administers `projectKey`.
 * Approving exceptions and changing the register need this.
 */
export async function canGovern(projectKey?: string): Promise<boolean> {
  const res = projectKey
    ? await api.asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER,ADMINISTER_PROJECTS&projectKey=${projectKey}`)
    : await api.asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
  if (!res.ok) return false;
  const body = (await res.json()) as { permissions?: Record<string, { havePermission?: boolean }> };
  return Object.values(body.permissions ?? {}).some((p) => p.havePermission);
}

/** Post a plain-text comment on an issue as the app. */
export async function commentOnIssue(key: string, paragraphs: string[]): Promise<void> {
  const body = {
    type: 'doc',
    version: 1,
    content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
  };
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${key}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ body }),
  });
  await json(res, `comment on ${key}`);
}

/** True when the calling user can see the issue. */
export async function userCanSeeIssue(key: string): Promise<boolean> {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}?fields=summary`);
  return res.ok;
}

/** True when the calling user can read the page, so nobody connects a page they cannot see. */
export async function userCanReadPage(id: string): Promise<boolean> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages/${id}`);
  return res.ok;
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

/** Read a page as the app, or as the signed-in user where one exists (resolvers), so sync works before the app has space access. */
export async function fetchPage(id: string, asUser = false): Promise<DecisionPage> {
  const client = asUser ? api.asUser() : api.asApp();
  const res = await client.requestConfluence(route`/wiki/api/v2/pages/${id}?body-format=atlas_doc_format`);
  const page = await json<PageResponse>(res, `read Confluence page ${id}`);
  return {
    id,
    title: page.title ?? '',
    url: `${page._links?.base ?? ''}${page._links?.webui ?? ''}`,
    adf: JSON.parse(page.body?.atlas_doc_format?.value ?? '{}'),
  };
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

