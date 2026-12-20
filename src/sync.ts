import { fetchPage } from './api';
import { extractDecisionParams } from './confluence/macroParams';
import { mergeIngested } from './decisions/merge';
import type { Decision } from './decisions/model';
import { parseDecision } from './decisions/parser';
import * as store from './store';

const FRESH_MS = 10 * 60 * 1000;

export interface PageReport {
  id: string;
  title?: string;
  url?: string;
  decisions?: number;
  error?: string;
}

export interface SyncReport {
  pages: PageReport[];
  decisions: Decision[];
  syncedAt: string;
}

async function readPage(id: string, out: Decision[], problems: string[], asUser: boolean): Promise<PageReport> {
  const page = await fetchPage(id, asUser);
  let count = 0;
  for (const input of extractDecisionParams(page.adf)) {
    try {
      out.push(parseDecision({ ...input, sourcePageId: id, sourceUrl: page.url }));
      count++;
    } catch (e) {
      problems.push(`"${page.title}": ${e instanceof Error ? e.message : e}`);
    }
  }
  return { id, title: page.title, url: page.url, decisions: count };
}

/**
 * Pull decision macros from the connected Confluence pages into this
 * installation's store. `asUser` reads with the signed-in user's access
 * (resolvers); triggers read as the app.
 */
export async function syncDecisions(asUser = false): Promise<SyncReport> {
  const state = await store.getSyncState();
  const ingested: Decision[] = [];
  const problems: string[] = [];
  const pages: PageReport[] = [];
  for (const id of state.pageIds) {
    try {
      pages.push(await readPage(id, ingested, problems, asUser));
    } catch (e) {
      pages.push({ id, error: e instanceof Error ? e.message : String(e) });
    }
  }
  const synced = pages.filter((p) => !p.error).map((p) => p.id);
  const { save, remove, duplicates } = mergeIngested(
    await store.listDecisions(),
    ingested,
    synced,
    state.pageIds,
    await store.getStatusOverrides()
  );
  await Promise.all([...save.map(store.saveDecision), ...remove.map(store.deleteDecision)]);
  for (const p of pages.filter((x) => x.error)) problems.push(`Page ${p.id} could not be read: ${p.error}`);
  for (const d of duplicates) problems.push(`Duplicate decision id ${d}; the first page wins.`);
  const syncedAt = new Date().toISOString();
  await store.saveSyncState({ ...state, lastSyncAt: syncedAt, lastError: problems.length ? problems.join(' ') : undefined });
  return { pages, decisions: await store.listDecisions(), syncedAt };
}

/** Stored decisions, re-synced first when the last sync is older than ten minutes. */
export async function currentDecisions(): Promise<Decision[]> {
  const { lastSyncAt } = await store.getSyncState();
  if (lastSyncAt && Date.now() - Date.parse(lastSyncAt) < FRESH_MS) return store.listDecisions();
  try {
    return (await syncDecisions()).decisions;
  } catch (e) {
    console.error(`tripwire: decision sync failed: ${e}`);
    return store.listDecisions();
  }
}
