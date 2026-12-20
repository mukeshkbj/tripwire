import { checkAndRecord, getConnectionId } from './checkAndRecord';
import { extractDecisionParams } from './confluence/macroParams';
import { fetchIssue, fetchPageBody, fetchPullRequest } from './jiraApi';
import { adfText, summarizeIssue, summarizePage, summarizePullRequest } from './normalize';
import { parseDecision } from './decisions/parser';
import { writeDecisionObject } from './graph';
import * as store from './store';

export async function onIssueEvent(event: { issue?: { key?: string } }) {
  const key = event.issue?.key;
  if (!key) return;
  const issue = await fetchIssue(key);
  if (issue.fields?.labels?.includes('tripwire-decision-source')) {
    const text = `${issue.fields.summary ?? ''} ${adfText(issue.fields.description)}`;
    const pageIds = text.match(/\d{5,}/g) ?? [];
    for (const pageId of new Set(pageIds)) {
      try {
        const { parsed } = await ingestPage(pageId);
        console.log(`tripwire: bootstrap ingested page ${pageId}: ${parsed} macros`);
      } catch (e) {
        console.error(`tripwire: bootstrap ingest page ${pageId} failed: ${e}`);
      }
    }
    return;
  }
  const result = await checkAndRecord(summarizeIssue(issue));
  console.log(`tripwire: issue ${key} check -> ${result.length} conflicts (${result.map((c) => c.decisionId).join(',') || 'none'})`);
}

export async function ingestPage(id: string): Promise<{ title: string; parsed: number }> {
  const { title, adf } = await fetchPageBody(id);
  const inputs = extractDecisionParams(adf);
  console.log(`tripwire: page ${id} "${title}" -> ${inputs.length} decision macros`);
  for (const input of inputs) {
    try {
      const decision = parseDecision({
        ...input,
        id: input.id.startsWith('DEC-') ? input.id : await store.nextDecisionId(),
        sourcePageId: id,
        status: input.status ?? 'proposed',
      });
      await store.saveDecision(decision);
      if (decision.status === 'accepted') {
        const connectionId = await getConnectionId();
        if (connectionId) await writeDecisionObject(decision);
      }
    } catch (e) {
      console.error(`tripwire: bad decision macro on page ${id}: ${e}`);
    }
  }
  return { title, parsed: inputs.length };
}

export async function onPageEvent(event: { page?: { id?: string }; content?: { id?: string } }) {
  const id = event.page?.id ?? event.content?.id;
  if (!id) return;
  const { title } = await ingestPage(id);
  await checkAndRecord(summarizePage(id, title, ''));
}

export async function onPrEvent(event: {
  pullrequest?: { id?: number | string };
  repository?: { workspace?: { slug?: string }; slug?: string };
}) {
  const id = event.pullrequest?.id;
  const workspace = event.repository?.workspace?.slug;
  const repo = event.repository?.slug;
  if (id == null || !workspace || !repo) return;
  await checkAndRecord(summarizePullRequest(await fetchPullRequest(workspace, repo, String(id))));
}

export async function rescan() {
  const { ingestDecisionPages } = await import('./checkAndRecord');
  await ingestDecisionPages().catch((e) => console.error(`tripwire: rescan ingest failed: ${e}`));
  for (const conflict of await store.listConflicts('open')) {
    if (conflict.targetType !== 'issue') continue;
    try {
      await checkAndRecord(summarizeIssue(await fetchIssue(conflict.targetId)));
    } catch (e) {
      console.error(`tripwire rescan failed for ${conflict.targetId}: ${e}`);
    }
  }
}
