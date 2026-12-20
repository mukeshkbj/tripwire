import { graph, types } from '@forge/teamwork-graph';
import type { Conflict, Decision } from './decisions/model';

function docEntity(
  id: string,
  displayName: string,
  url: string,
  text: string,
  sequence: number,
  associations?: types.Associations
): types.DocumentEntity {
  return {
    schemaVersion: '1.0',
    id,
    updateSequenceNumber: sequence,
    displayName,
    url,
    createdAt: new Date().toISOString(),
    lastUpdatedAt: new Date().toISOString(),
    permissions: { accessControls: [{ principals: [{ type: 'EVERYONE' }] }] },
    associations,
    'atlassian:document': {
      type: { category: 'document' },
      content: { mimeType: 'text/plain', text },
    },
  };
}

export async function writeDecisionObject(d: Decision): Promise<void> {
  const text = `Status: ${d.status}\nOwner: ${d.owner}\nRule: ${d.rule}\nRationale: ${d.rationale ?? ''}`;
  await graph.setEntities({
    entities: [docEntity(`tripwire-decision-${d.id}`, `${d.id}: ${d.title}`, d.sourceUrl ?? '', text, d.version)],
  });
}

export async function writeConflictObject(c: Conflict): Promise<void> {
  const text = `Decision: ${c.decisionId}\nVerdict: ${c.verdict}\nStatus: ${c.status}\nEvidence: ${c.evidence}`;
  const associations: types.Associations = {
    set: [{ associationType: 'issueIdOrKeys', values: [c.targetId] }],
  };
  await graph.setEntities({
    entities: [
      docEntity(`tripwire-conflict-${c.id}`, `Conflict ${c.id}: ${c.targetId} vs ${c.decisionId}`, '', text, 1, associations),
    ],
  });
}
