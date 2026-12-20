import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Link,
  Select,
  SectionMessage,
  Spinner,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  Textfield,
  User,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { ago, ConflictStatus, DecisionStatus, type ConflictView } from './shared';

interface DecisionRow {
  id: string;
  title: string;
  rule: string;
  owner: string;
  status: 'accepted' | 'proposed' | 'superseded' | 'deprecated';
  sourceUrl?: string;
  supersedes?: string;
  openConflicts: number;
  exceptions: number;
}

interface RegisterData {
  decisions: DecisionRow[];
  conflicts: ConflictView[];
  sync: { pageIds: string[]; lastSyncAt?: string; lastError?: string };
  canEdit: boolean;
  canApprove: boolean;
  error?: string;
}

const panel = xcss({ paddingBlock: 'space.200' });

function Setup({ onData }: { onData: (d: RegisterData) => void }) {
  const [spaces, setSpaces] = useState<{ label: string; value: string }[] | null>(null);
  const [spacesError, setSpacesError] = useState(false);
  const [space, setSpace] = useState<string | null>(null);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState<'sample' | 'connect' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke('listSpaces')
      .then((r) => {
        const list = (r as { spaces: { id: string; key: string; name: string }[] }).spaces;
        setSpaces(list.map((s) => ({ label: `${s.name} (${s.key})`, value: s.id })));
      })
      .catch(() => {
        setSpaces([]);
        setSpacesError(true);
      });
  }, []);

  const run = async (kind: 'sample' | 'connect') => {
    setBusy(kind);
    setError(null);
    try {
      const res = (kind === 'sample'
        ? await invoke('createSamplePage', { spaceId: space })
        : await invoke('addSource', { ref })) as RegisterData;
      if (res.error) setError(res.error);
      else onData(res);
    } catch {
      setError('That did not work. Check that you can edit the chosen Confluence space, then try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Stack space="space.300">
      <SectionMessage appearance="information" title="Connect your decision register">
        <Text>
          Tripwire reads decisions from Tripwire Decision macros on Confluence pages, then checks every new or edited
          issue against them. Start with the sample register, or connect a page your team already uses.
        </Text>
      </SectionMessage>
      <Stack space="space.100">
        <Heading size="small">Start with a sample register</Heading>
        <Text>Creates a Confluence page with ten example decisions for a payments team, then connects it.</Text>
        <Label labelFor="space">Confluence space</Label>
        <Inline space="space.100" alignBlock="end">
          <Box xcss={xcss({ width: '320px' })}>
            <Select
              inputId="space"
              isLoading={spaces === null}
              options={spaces ?? []}
              onChange={(o: { value: string } | null) => setSpace(o?.value ?? null)}
              placeholder="Choose a space"
            />
          </Box>
          <Button appearance="primary" isDisabled={!space || busy !== null} onClick={() => run('sample')}>
            {busy === 'sample' ? 'Creating…' : 'Create sample register'}
          </Button>
        </Inline>
        {spacesError && (
          <Text color="color.text.danger">
            Tripwire could not list your Confluence spaces. Check that the app is installed in Confluence, then reload
            this page.
          </Text>
        )}
      </Stack>
      <Stack space="space.100">
        <Heading size="small">Or connect an existing page</Heading>
        <Text>Paste the link to a Confluence page that contains Tripwire Decision macros.</Text>
        <Label labelFor="ref">Confluence page link</Label>
        <Inline space="space.100" alignBlock="end">
          <Box xcss={xcss({ width: '320px' })}>
            <Textfield id="ref" onChange={(e) => setRef(e.target.value)} placeholder="https://…/wiki/spaces/…/pages/…" />
          </Box>
          <Button isDisabled={!ref.trim() || busy !== null} onClick={() => run('connect')}>
            {busy === 'connect' ? 'Connecting…' : 'Connect page'}
          </Button>
        </Inline>
      </Stack>
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
    </Stack>
  );
}

function DecisionsTable({ data, onAccept }: { data: RegisterData; onAccept: (id: string) => void }) {
  return (
    <DynamicTable
      caption="Decisions"
      head={{
        cells: [
          { key: 'id', content: 'ID', isSortable: true, width: 9 },
          { key: 'decision', content: 'Decision', width: 45 },
          { key: 'owner', content: 'Owner', isSortable: true, width: 15 },
          { key: 'status', content: 'Status', isSortable: true },
          { key: 'conflicts', content: 'Open conflicts', isSortable: true },
          { key: 'actions', content: '' },
        ],
      }}
      rows={data.decisions.map((d) => ({
        key: d.id,
        cells: [
          { key: Number(d.id.replace(/\D/g, '')) || d.id, content: <Text weight="semibold">{d.id}</Text> },
          {
            key: d.title,
            content: (
              <Stack space="space.050">
                {d.sourceUrl ? (
                  <Link href={d.sourceUrl} openNewTab>
                    {d.title}
                  </Link>
                ) : (
                  <Text weight="medium">{d.title}</Text>
                )}
                <Text size="small" color="color.text.subtle">
                  {d.rule}
                </Text>
                {d.supersedes && (
                  <Text size="small" color="color.text.subtle">
                    Replaces {d.supersedes}
                  </Text>
                )}
              </Stack>
            ),
          },
          { key: d.owner, content: <Text>{d.owner}</Text> },
          { key: d.status, content: <DecisionStatus status={d.status} /> },
          {
            key: d.openConflicts,
            content: <Badge appearance={d.openConflicts ? 'important' : 'default'}>{d.openConflicts}</Badge>,
          },
          {
            key: 'actions',
            content:
              d.status === 'proposed' && data.canEdit ? (
                <Button appearance="subtle" onClick={() => onAccept(d.id)}>
                  Accept
                </Button>
              ) : (
                ''
              ),
          },
        ],
      }))}
      emptyView={<Text>No decisions found on the connected pages.</Text>}
    />
  );
}

function ConflictsTable({ data, onApprove }: { data: RegisterData; onApprove: (id: string) => void }) {
  const rows = [...data.conflicts].sort((a, b) => Number(Boolean(b.exception && !b.exception.approver)) - Number(Boolean(a.exception && !a.exception.approver)));
  return (
    <DynamicTable
      caption="Conflicts"
      head={{
        cells: [
          { key: 'issue', content: 'Issue', width: 10 },
          { key: 'decision', content: 'Decision', width: 28 },
          { key: 'evidence', content: 'Evidence', width: 30 },
          { key: 'status', content: 'Status' },
          { key: 'exception', content: 'Exception' },
        ],
      }}
      rows={rows.map((c) => {
        const pending = c.status === 'open' && c.exception && !c.exception.approver;
        return {
          key: c.id,
          cells: [
            { key: c.targetId, content: <Link href={`/browse/${c.targetId}`}>{c.targetId}</Link> },
            { key: c.decisionId, content: <Text>{`${c.decisionId} · ${c.title}`}</Text> },
            { key: c.evidence, content: c.evidence ? <Text as="em">“{c.evidence}”</Text> : <Text>—</Text> },
            { key: c.status, content: <ConflictStatus status={c.status} verdict={c.verdict} /> },
            {
              key: 'exception',
              content: c.exception ? (
                <Stack space="space.050">
                  <Text size="small">{c.exception.reason}</Text>
                  <Inline space="space.050" alignBlock="center">
                    <Text size="small" color="color.text.subtle">
                      Requested by
                    </Text>
                    {c.exception.requestedBy === 'unknown' ? <Text size="small">unknown</Text> : <User accountId={c.exception.requestedBy} />}
                  </Inline>
                  {c.exception.expiry && (
                    <Text size="small" color="color.text.subtle">
                      Ends {c.exception.expiry}
                    </Text>
                  )}
                  {pending && data.canApprove && (
                    <Inline>
                      <Button appearance="primary" onClick={() => onApprove(c.id)}>
                        Approve
                      </Button>
                    </Inline>
                  )}
                </Stack>
              ) : (
                <Text>—</Text>
              ),
            },
          ],
        };
      })}
      emptyView={<Text>No open conflicts. New and edited issues are checked automatically.</Text>}
    />
  );
}

type Act = (fn: string, payload?: Record<string, unknown>) => Promise<boolean>;

function Sources({ data, act }: { data: RegisterData; act: Act }) {
  const [ref, setRef] = useState('');
  const [fieldKey, setFieldKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setBusy(true);
    if (await act('addSource', { ref })) {
      setRef('');
      setFieldKey((k) => k + 1);
    }
    setBusy(false);
  };
  return (
    <Stack space="space.200">
      <Text>{`Decisions are read from these Confluence pages. Last sync ${ago(data.sync.lastSyncAt)}.`}</Text>
      <Stack space="space.100">
        {data.sync.pageIds.map((id) => (
          <Inline key={id} space="space.100" alignBlock="center">
            <Text>{`Page ${id}`}</Text>
            {data.canEdit && (
              <Button appearance="subtle" onClick={() => act('removeSource', { pageId: id })}>
                Disconnect
              </Button>
            )}
          </Inline>
        ))}
      </Stack>
      {data.canEdit && (
        <Stack space="space.100">
          <Label labelFor="new-source">Add a Confluence page</Label>
          <Inline space="space.100" alignBlock="end">
            <Box xcss={xcss({ width: '320px' })}>
              <Textfield key={fieldKey} id="new-source" onChange={(e) => setRef(e.target.value)} placeholder="Page link or id" />
            </Box>
            <Button isDisabled={!ref.trim() || busy} onClick={add}>
              {busy ? 'Connecting…' : 'Connect page'}
            </Button>
          </Inline>
        </Stack>
      )}
    </Stack>
  );
}

function App() {
  const [data, setData] = useState<RegisterData | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    invoke('getRegister')
      .then((d) => setData(d as RegisterData))
      .catch(() => setNotice('Tripwire could not load the register. Reload the page to try again.'));
  }, []);

  /** Runs a resolver call, shows its error, and refreshes the register. True on success. */
  const act: Act = async (fn, payload = {}) => {
    setBusy(fn);
    setNotice(null);
    try {
      const res = (await invoke(fn, payload)) as Partial<RegisterData> & { error?: string };
      if (res.error) {
        setNotice(res.error);
        return false;
      }
      setData(res.decisions ? (res as RegisterData) : ((await invoke('getRegister')) as RegisterData));
      return true;
    } catch {
      setNotice('That did not finish. Try again in a minute.');
      return false;
    } finally {
      setBusy(null);
    }
  };

  if (!data) return notice ? <SectionMessage appearance="error">{notice}</SectionMessage> : <Spinner label="Loading decisions" />;

  const open = data.conflicts.filter((c) => c.status === 'open').length;
  const pending = data.conflicts.filter((c) => c.status === 'open' && c.exception && !c.exception.approver).length;
  const connected = data.sync.pageIds.length > 0 || data.decisions.length > 0;

  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center" shouldWrap>
        <Stack space="space.050">
          <Heading size="large">Decision register</Heading>
          <Text color="color.text.subtle">
            {connected
              ? `${data.decisions.length} decisions · ${open} open conflicts in this project · ${pending} exceptions waiting · synced ${ago(data.sync.lastSyncAt)}`
              : 'Team decisions, checked against every issue in Jira.'}
          </Text>
        </Stack>
        {connected && (
          <Button isDisabled={busy !== null} onClick={() => act('syncNow')}>
            {busy === 'syncNow' ? 'Syncing…' : 'Sync from Confluence'}
          </Button>
        )}
      </Inline>
      {notice && <SectionMessage appearance="warning">{notice}</SectionMessage>}
      {data.sync.lastError && (
        <SectionMessage appearance="warning" title="Some decisions could not be read">
          <Text>{data.sync.lastError}</Text>
          <Text>If a page cannot be read, give the Tripwire app view access to its space, then sync again.</Text>
        </SectionMessage>
      )}
      {!connected ? (
        data.canEdit ? (
          <Setup onData={setData} />
        ) : (
          <SectionMessage appearance="information" title="No decision register yet">
            <Text>Ask a Jira admin or an admin of this project to connect one on this page.</Text>
          </SectionMessage>
        )
      ) : (
        <Tabs id="register-tabs">
          <TabList>
            <Tab>Decisions</Tab>
            <Tab>{`Conflicts (${open})`}</Tab>
            <Tab>Sources</Tab>
          </TabList>
          <TabPanel>
            <Box xcss={panel}>
              <DecisionsTable data={data} onAccept={(id) => act('acceptDecision', { id })} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={panel}>
              <ConflictsTable data={data} onApprove={(conflictId) => act('approveException', { conflictId })} />
            </Box>
          </TabPanel>
          <TabPanel>
            <Box xcss={panel}>
              <Sources data={data} act={act} />
            </Box>
          </TabPanel>
        </Tabs>
      )}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
