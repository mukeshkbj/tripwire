import Resolver from '@forge/resolver';
import { parseDecision } from './decisions/parser';
import { writeDecisionObject } from './graph';
import { getConnectionId } from './checkAndRecord';
import * as store from './store';

const panel = new Resolver();
const register = new Resolver();
const macro = new Resolver();

panel.define('getIssuePanelData', async (req) => {
  const issueKey = (req.context?.extension as { issue?: { key?: string } } | undefined)?.issue?.key;
  if (!issueKey) return { cards: [] };
  const conflicts = (await store.listConflicts()).filter(
    (c) => c.targetId === issueKey && (c.status === 'open' || c.status === 'changed')
  );
  const decisions = await store.listDecisions();
  return {
    cards: conflicts.map((c) => ({
      conflictId: c.id,
      decisionId: c.decisionId,
      title: decisions.find((d) => d.id === c.decisionId)?.title ?? c.decisionId,
      rule: decisions.find((d) => d.id === c.decisionId)?.rule ?? '',
      owner: decisions.find((d) => d.id === c.decisionId)?.owner ?? '',
      evidence: c.evidence,
      verdict: c.verdict,
      sourceUrl: decisions.find((d) => d.id === c.decisionId)?.sourceUrl ?? null,
    })),
  };
});

register.define('getRegisterData', async () => {
  const decisions = await store.listDecisions();
  const conflicts = await store.listConflicts();
  return {
    decisions: decisions.map((d) => ({
      ...d,
      openConflicts: conflicts.filter((c) => c.decisionId === d.id && c.status === 'open').length,
      exceptions: conflicts.filter((c) => c.decisionId === d.id && c.status === 'excepted').length,
    })),
  };
});

macro.define('getMacroData', async (req) => {
  const ext = req.context?.extension as
    | { parameters?: Record<string, unknown>; localId?: string; macro?: { parameters?: Record<string, unknown> } }
    | undefined;
  const params = ext?.parameters ?? ext?.macro?.parameters ?? {};
  if (typeof params.rule === 'string' && params.rule) {
    const id = String(params.id ?? ext?.localId ?? `DEC-${await store.nextDecisionId()}`);
    try {
      const decision = parseDecision({ ...params, id, status: params.status ?? 'proposed', sourcePageId: null });
      await store.saveDecision(decision);
      if (decision.status === 'accepted') {
        const connectionId = await getConnectionId();
        if (connectionId) await writeDecisionObject(decision);
      }
      return { params, decision };
    } catch (e) {
      console.error(`tripwire: bad macro params: ${e}`);
      return { params, decision: null };
    }
  }
  const localId = params.localId ?? ext?.localId;
  const decision = localId ? await store.getDecision(String(localId)) : null;
  return { params, decision };
});

export const issuePanelHandler = panel.getDefinitions();
export const registerHandler = register.getDefinitions();
export const macroHandler = macro.getDefinitions();
