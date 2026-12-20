import { fetchIssue } from './api';
import { checkChange } from './checkAndRecord';
import { reopenExpired } from './decisions/exceptions';
import { summarizeIssue } from './normalize';
import * as store from './store';
import { syncDecisions } from './sync';

interface IssueEvent {
  issue?: { key?: string };
  changelog?: { items?: { field?: string }[] };
}

const CHECKED_FIELDS = new Set(['summary', 'description', 'labels', 'Component', 'components']);

export async function onIssueEvent(event: IssueEvent) {
  const key = event.issue?.key;
  if (!key) return;
  const items = event.changelog?.items;
  if (items && !items.some((i) => CHECKED_FIELDS.has(i.field ?? ''))) return;
  await checkChange(summarizeIssue(await fetchIssue(key)), true);
}

/** Daily: re-sync decisions, reopen conflicts whose exception expired, re-check issues with open conflicts. */
export async function rescan() {
  await syncDecisions().catch((e) => console.error(`tripwire: rescan sync failed: ${e}`));
  const today = new Date().toISOString().slice(0, 10);
  const reopened = reopenExpired(await store.listConflicts('excepted'), await store.listExceptions(), today);
  await Promise.all(reopened.map(store.saveConflict));
  const targets = new Set(
    (await store.listConflicts('open')).filter((c) => c.targetType === 'issue').map((c) => c.targetId)
  );
  for (const key of targets) {
    try {
      await checkChange(summarizeIssue(await fetchIssue(key)), true);
    } catch (e) {
      console.error(`tripwire: rescan failed for ${key}: ${e}`);
    }
  }
}
