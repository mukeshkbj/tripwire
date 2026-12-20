import Resolver from '@forge/resolver';
import { getAppContext } from '@forge/api';
import { canGovern, createPage, fetchIssue, listSpaces, userCanReadPage } from './api';
import { acceptDecision, approveException, conflictsView, decisionsWithCounts, requestException, visibleToCaller } from './actions';
import { checkChange } from './checkAndRecord';
import { parsePageRef } from './confluence/pageRef';
import { summarizeIssue } from './normalize';
import { samplePageAdf } from './sample';
import * as store from './store';
import { syncDecisions } from './sync';

interface Req {
  payload: Record<string, unknown>;
  context: {
    accountId?: string;
    extension?: { issue?: { key?: string }; project?: { key?: string } };
  };
}

const text = (v: unknown) => (v == null ? '' : String(v).trim());
const NOT_ALLOWED = { error: 'Only a Jira admin or an admin of this project can change the register.' };

function issueKey(req: Req): string {
  const key = req.context.extension?.issue?.key;
  if (!key) throw new Error('no issue in context');
  return key;
}

const panel = new Resolver();

async function issueView(key: string) {
  const [run, conflicts, decisions] = await Promise.all([
    store.getCheckRun(key),
    conflictsView({ targetId: key }),
    store.listDecisions(),
  ]);
  return { issueKey: key, run, conflicts, decisionsInRegister: decisions.length };
}

panel.define('getIssue', async (req: Req) => issueView(issueKey(req)));

panel.define('recheck', async (req: Req) => {
  const key = issueKey(req);
  const issue = await fetchIssue(key);
  if (issue) await checkChange(summarizeIssue(issue), true);
  return issueView(key);
});

panel.define('requestException', async (req: Req) => {
  const conflictId = text(req.payload.conflictId);
  if (!conflictId.endsWith(`-${issueKey(req)}`)) return { error: 'That conflict belongs to another issue.' };
  return requestException(conflictId, text(req.payload.reason), text(req.payload.expiry), req.context.accountId ?? 'unknown');
});

const register = new Resolver();

const projectKey = (req: Req) => req.context.extension?.project?.key;

async function registerView(req: Req) {
  const decisions = await decisionsWithCounts();
  const [conflicts, sync, canEdit, canApprove] = await Promise.all([
    conflictsView({ projectKey: projectKey(req) }).then(visibleToCaller),
    store.getSyncState(),
    canGovern(),
    canGovern(projectKey(req)),
  ]);
  return { decisions, conflicts, sync, canEdit, canApprove };
}

/** The register is shared by every project, so changing it needs Jira admin. */
async function governed<T>(fn: () => Promise<T>) {
  if (!(await canGovern())) return NOT_ALLOWED;
  return fn();
}

register.define('getRegister', registerView);

register.define('syncNow', async (req: Req) => {
  await syncDecisions(true);
  return registerView(req);
});

async function connect(req: Req, pageId: string) {
  const state = await store.getSyncState();
  await store.saveSyncState({ ...state, pageIds: [...new Set([...state.pageIds, pageId])] });
  await syncDecisions(true);
  return registerView(req);
}

register.define('addSource', (req: Req) =>
  governed(async () => {
    const id = parsePageRef(text(req.payload.ref));
    if (!id) return { error: 'Paste a Confluence page link or page id.' };
    if (!(await userCanReadPage(id))) return { error: 'You cannot view that page, or it does not exist.' };
    return connect(req, id);
  })
);

register.define('removeSource', (req: Req) =>
  governed(async () => {
    const id = text(req.payload.pageId);
    const state = await store.getSyncState();
    await store.saveSyncState({ ...state, pageIds: state.pageIds.filter((p) => p !== id) });
    await syncDecisions(true);
    return registerView(req);
  })
);

register.define('listSpaces', async () => ({ spaces: await listSpaces() }));

register.define('createSamplePage', (req: Req) =>
  governed(async () => {
    const spaceId = text(req.payload.spaceId);
    if (!spaceId) return { error: 'Pick a Confluence space.' };
    const app = getAppContext();
    const adf = samplePageAdf({
      appId: app.appAri.appId,
      environmentId: app.environmentAri.environmentId,
      environmentType: app.environmentType,
    });
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const page = await createPage(spaceId, `Tripwire decisions (sample) ${stamp}`, adf);
    return { ...(await connect(req, page.id)), page };
  })
);

register.define('approveException', async (req: Req) =>
  approveException(text(req.payload.conflictId), req.context.accountId ?? 'unknown')
);

register.define('acceptDecision', async (req: Req) => acceptDecision(text(req.payload.id)));

export const issuePanelHandler = panel.getDefinitions();
export const registerHandler = register.getDefinitions();
