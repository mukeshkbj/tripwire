import { fetchPage, findLabelledPages } from './api';
import { extractDecisionParams } from './confluence/macroParams';
import { mergeIngested } from './decisions/merge';
import type { Decision } from './decisions/model';
import { parseDecision } from './decisions/parser';
import * as store from './store';

const FRESH_MS = 10 * 60 * 1000;

export interface SyncReport {
  pages: { id: string; title?: string; url?: string; decisions?: number; error?: string }[];
  decisions: Decision[];
  syncedAt: string;
}

async function readPage(id: string, out: Decision[]): Promise<SyncReport['pages'][number]> {
  const page = await fetchPage(id);
  let count = 0;
  for (const input of extractDecisionParams(page.adf)) {
    try {
      out.push(parseDecision({ ...input, sourcePageId: id, sourceUrl: page.url }));
      count++;
    } catch (e) {
      console.warn(`tripwire: skipped decision ${input.id} on page ${id}: ${e}`);
    }
  }
  return { id, title: page.title, url: page.url, decisions: count };
}

/** Pull decision macros from the configured and labelled Confluence pages into this installation's store. */
export async function syncDecisions(): Promise<SyncReport> {
  const state = await store.getSyncState();
  const labelled = await findLabelledPages().catch((e) => {
    console.warn(`tripwire: label search failed: ${e}`);
    return [] as string[];
  });
  const pageIds = [...new Set([...state.pageIds, ...labelled])];
  const ingested: Decision[] = [];
  const pages: SyncReport['pages'] = [];
  for (const id of pageIds) {
    try {
      pages.push(await readPage(id, ingested));
    } catch (e) {
      pages.push({ id, error: String(e instanceof Error ? e.message : e) });
    }
  }
  const stored = await store.listDecisions();
  const synced = pages.filter((p) => !p.error).map((p) => p.id);
  const { save, remove } = mergeIngested(stored, ingested, synced, await store.getStatusOverrides());
  await Promise.all([...save.map(store.saveDecision), ...remove.map(store.deleteDecision)]);
  const syncedAt = new Date().toISOString();
  const failed = pages.filter((p) => p.error);
  await store.saveSyncState({
    ...state,
    lastSyncAt: syncedAt,
    lastError: failed.length ? failed.map((p) => `${p.id}: ${p.error}`).join('; ') : undefined,
  });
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
