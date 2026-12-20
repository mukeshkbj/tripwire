import { conflictsOf, runCheck } from './checks/pipeline';
import { buildScopeIndex } from './decisions/scopeIndex';
import type { ChangeSummary, Conflict } from './decisions/model';
import { createLlm } from './forgeLlm';
import { writeConflictObject } from './graph';
import { discoverDecisionPages } from './jiraApi';
import { ingestPage } from './triggers';
import * as store from './store';

export interface RecordedConflict extends Conflict {
  decisionTitle: string;
  decisionOwner: string;
  sourceUrl?: string;
}

export async function getConnectionId(): Promise<string | null> {
  return store.getConfig('connection-id');
}

export async function ingestDecisionPages() {
  try {
    const pageIds = await discoverDecisionPages();
    console.log(`tripwire: ingest start, pages=${pageIds.join(',') || 'none'}`);
    for (const pageId of pageIds) {
      try {
        const { parsed } = await ingestPage(pageId);
        console.log(`tripwire: ingested page ${pageId}: ${parsed} macros`);
      } catch (e) {
        console.error(`tripwire: ingest page ${pageId} failed: ${e}`);
      }
    }
  } catch (e) {
    console.error(`tripwire: decision discovery failed: ${e}`);
  }
  return store.listDecisions();
}

export async function checkAndRecord(change: ChangeSummary): Promise<RecordedConflict[]> {
  let decisions = await store.listDecisions();
  if (decisions.length === 0) decisions = await ingestDecisionPages();
  const outcome = await runCheck(change, buildScopeIndex(decisions), createLlm());
  console.log(
    `tripwire: ${change.targetType} ${change.targetId} -> ${outcome.status}, ` +
      `${decisions.length} decisions [${decisions.map((d) => `${d.id}:${d.status}`).join(',')}], ${outcome.checks.map((c) => `${c.decision.id}:${c.result.verdict}`).join(' ') || 'no checks'}`
  );
  const connectionId = await getConnectionId();
  const out: RecordedConflict[] = [];
  for (const c of conflictsOf(outcome)) {
    const conflict: Conflict = {
      id: `tw-${c.decision.id}-${change.targetId}`,
      decisionId: c.decision.id,
      targetType: change.targetType,
      targetId: change.targetId,
      verdict: c.result.verdict === 'conflicts' ? 'conflicts' : 'unclear',
      evidence: c.result.quote,
      status: 'open',
    };
    const existing = await store.findConflict(conflict.decisionId, conflict.targetId);
    if (existing?.status === 'excepted' || existing?.status === 'superseded') continue;
    await store.saveConflict(conflict);
    if (connectionId) await writeConflictObject(conflict);
    out.push({
      ...conflict,
      decisionTitle: c.decision.title,
      decisionOwner: c.decision.owner,
      sourceUrl: c.decision.sourceUrl,
    });
  }
  return out;
}
