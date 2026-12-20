import Resolver from '@forge/resolver';
import { getAppContext } from '@forge/api';
import { createPage, fetchIssue, labelPage, listSpaces } from './api';
import {
  approveException,
  conflictsView,
  decisionsWithCounts,
  requestException,
  setDecisionStatus,
} from './actions';
import { checkChange } from './checkAndRecord';
import { parsePageRef } from './confluence/pageRef';
import { summarizeIssue } from './normalize';
import { samplePageAdf } from './sample';
import * as store from './store';
import { syncDecisions } from './sync';

type Req = { payload: Record<string, unknown>; context: { accountId?: string } };

const text = (v: unknown) => (v == null ? '' : String(v).trim());
const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;

function issueKey(req: Req): string {
  const key = text(req.payload.issueKey);
  if (!ISSUE_KEY.test(key)) throw new Error('invalid issue key');
  return key;
}

const panel = new Resolver();

async function issueView(key: string) {
  const [run, conflicts, sync, decisions] = await Promise.all([
    store.getCheckRun(key),
    conflictsView({ targetId: key }),
    store.getSyncState(),
    store.listDecisions(),
  ]);
  return { issueKey: key, run, conflicts, decisionsInRegister: decisions.length, sourcesConfigured: sync.pageIds.length > 0 };
}

panel.define('getIssue', async (req: Req) => issueView(issueKey(req)));

panel.define('recheck', async (req: Req) => {
  const key = issueKey(req);
  await checkChange(summarizeIssue(await fetchIssue(key)), true);
  return issueView(key);
});

panel.define('requestException', async (req: Req) =>
  requestException(text(req.payload.conflictId), text(req.payload.reason), text(req.payload.expiry), req.context.accountId ?? 'unknown')
);

const register = new Resolver();

async function registerView() {
  const [decisions, conflicts, sync] = await Promise.all([
    decisionsWithCounts(),
    conflictsView(),
    store.getSyncState(),
  ]);
  return { decisions, conflicts, sync };
}

register.define('getRegister', registerView);

register.define('syncNow', async () => {
  const report = await syncDecisions();
  return { ...(await registerView()), report };
});

register.define('addSource', async (req: Req) => {
  const id = parsePageRef(text(req.payload.ref));
  if (!id) return { error: 'Paste a Confluence page link or page id.' };
  const state = await store.getSyncState();
  await store.saveSyncState({ ...state, pageIds: [...new Set([...state.pageIds, id])] });
  const report = await syncDecisions();
  return { ...(await registerView()), report };
});

register.define('removeSource', async (req: Req) => {
  const id = text(req.payload.pageId);
  const state = await store.getSyncState();
  await store.saveSyncState({ ...state, pageIds: state.pageIds.filter((p) => p !== id) });
  return registerView();
});

register.define('listSpaces', async () => ({ spaces: await listSpaces() }));

register.define('createSamplePage', async (req: Req) => {
  const spaceId = text(req.payload.spaceId);
  if (!spaceId) return { error: 'Pick a Confluence space.' };
  const app = getAppContext();
  const adf = samplePageAdf({
    appId: app.appAri.appId,
    environmentId: app.environmentAri.environmentId,
    environmentType: app.environmentType,
  });
  const page = await createPage(spaceId, `Tripwire decisions ${new Date().toISOString().slice(0, 10)}`, adf);
  await labelPage(page.id).catch((e) => console.warn(`tripwire: could not label sample page: ${e}`));
  const state = await store.getSyncState();
  await store.saveSyncState({ ...state, pageIds: [...new Set([...state.pageIds, page.id])] });
  const report = await syncDecisions();
  return { ...(await registerView()), report, page };
});

register.define('approveException', async (req: Req) =>
  approveException(text(req.payload.conflictId), req.context.accountId ?? 'unknown')
);

register.define('confirmDecision', async (req: Req) => setDecisionStatus(text(req.payload.id), 'accepted'));

export const issuePanelHandler = panel.getDefinitions();
export const registerHandler = register.getDefinitions();
