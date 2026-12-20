import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DatePicker,
  Inline,
  Label,
  Link,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  useProductContext,
  xcss,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { ago, ConflictStatus, type ConflictView } from './shared';

interface IssueData {
  issueKey: string;
  run: { at: string; status: string; decisionIds: string[] } | null;
  conflicts: ConflictView[];
  decisionsInRegister: number;
  sourcesConfigured: boolean;
}

const card = xcss({
  borderColor: 'color.border',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  borderRadius: 'border.radius',
  padding: 'space.150',
});

const quote = xcss({
  backgroundColor: 'color.background.neutral',
  borderRadius: 'border.radius',
  paddingBlock: 'space.050',
  paddingInline: 'space.100',
});

const RUN_STATUS: Record<string, [React.ComponentProps<typeof Lozenge>['appearance'], string]> = {
  conflicts: ['removed', 'Conflicts with a decision'],
  unclear: ['moved', 'Needs a look'],
  unavailable: ['default', 'Check unavailable'],
  clear: ['success', 'Clear'],
  'no-applicable-decisions': ['success', 'No decision applies'],
};

function ExceptionForm({ conflictId, onDone }: { conflictId: string; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [expiry, setExpiry] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    setSaving(true);
    const res = (await invoke('requestException', { conflictId, reason, expiry })) as { error?: string };
    setSaving(false);
    if (res.error) setError(res.error);
    else onDone();
  };
  return (
    <Stack space="space.100">
      <Label labelFor={`reason-${conflictId}`}>Why is an exception justified?</Label>
      <TextArea id={`reason-${conflictId}`} value={reason} onChange={(e) => setReason(e.target.value)} />
      <Label labelFor={`expiry-${conflictId}`}>Exception ends on (optional)</Label>
      <DatePicker id={`expiry-${conflictId}`} value={expiry} onChange={(v) => setExpiry(v ?? '')} />
      {error && <Text color="color.text.danger">{error}</Text>}
      <Inline space="space.100">
        <Button appearance="primary" isDisabled={!reason.trim() || saving} onClick={submit}>
          Send to decision owner
        </Button>
        <Button appearance="subtle" onClick={onDone}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}

function ConflictCard({ c, onChange }: { c: ConflictView; onChange: () => void }) {
  const [asking, setAsking] = useState(false);
  const pending = c.exception && !c.exception.approver;
  return (
    <Box xcss={card}>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <ConflictStatus status={c.status} verdict={c.verdict} />
          <Text weight="semibold">
            {c.decisionId} · {c.title}
          </Text>
        </Inline>
        <Text>{c.rule}</Text>
        {c.evidence && (
          <Stack space="space.050">
            <Text size="small" color="color.text.subtle">
              {c.verdict === 'conflicts' ? 'This issue says' : 'Worth checking'}
            </Text>
            <Box xcss={quote}>
              <Text as="em">“{c.evidence}”</Text>
            </Box>
          </Stack>
        )}
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Text size="small" color="color.text.subtle">
            Owner: {c.owner}
          </Text>
          {c.link && (
            <Link href={c.link} openNewTab>
              Read the decision
            </Link>
          )}
        </Inline>
        {c.status === 'excepted' && c.exception && (
          <Text size="small">
            Exception approved{c.exception.expiry ? ` until ${c.exception.expiry}` : ''}: {c.exception.reason}
          </Text>
        )}
        {pending && (
          <Text size="small">
            Exception requested{c.exception?.expiry ? ` until ${c.exception.expiry}` : ''}. Waiting for {c.owner}.
          </Text>
        )}
        {c.status === 'open' && !pending && !asking && (
          <Inline>
            <Button appearance="subtle" onClick={() => setAsking(true)}>
              Request an exception
            </Button>
          </Inline>
        )}
        {asking && (
          <ExceptionForm
            conflictId={c.id}
            onDone={() => {
              setAsking(false);
              onChange();
            }}
          />
        )}
      </Stack>
    </Box>
  );
}

function App() {
  const context = useProductContext();
  const issueKey = (context?.extension as { issue?: { key?: string } } | undefined)?.issue?.key;
  const [data, setData] = useState<IssueData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (fn: 'getIssue' | 'recheck') => {
    if (!issueKey) return;
    setBusy(true);
    setError(null);
    try {
      setData((await invoke(fn, { issueKey })) as IssueData);
    } catch (e) {
      setError(fn === 'recheck' ? 'The check did not finish. Try again in a minute.' : 'Tripwire could not load this issue.');
    }
    setBusy(false);
  };

  useEffect(() => {
    load('getIssue');
  }, [issueKey]);

  if (!data) return error ? <SectionMessage appearance="error">{error}</SectionMessage> : <Spinner label="Loading Tripwire" />;

  if (data.decisionsInRegister === 0) {
    return (
      <SectionMessage appearance="information" title="No decisions connected yet">
        <Text>
          Open the Tripwire Decisions page in this project's sidebar to connect a Confluence decision register. Then this
          issue is checked automatically.
        </Text>
      </SectionMessage>
    );
  }

  const [appearance, label] = data.run ? RUN_STATUS[data.run.status] ?? RUN_STATUS.unclear : ['default' as const, 'Not checked yet'];
  const shown = data.conflicts.filter((c) => c.status === 'open' || c.status === 'excepted');

  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center" spread="space-between" shouldWrap>
        <Inline space="space.100" alignBlock="center">
          <Lozenge appearance={appearance} isBold>
            {label}
          </Lozenge>
          <Text size="small" color="color.text.subtle">
            {data.run
              ? `${data.run.decisionIds.length} of ${data.decisionsInRegister} decisions in scope · checked ${ago(data.run.at)}`
              : `${data.decisionsInRegister} decisions in the register`}
          </Text>
        </Inline>
        <Button appearance="subtle" isDisabled={busy} onClick={() => load('recheck')}>
          {busy ? 'Checking…' : 'Check again'}
        </Button>
      </Inline>
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {data.run?.status === 'unavailable' && (
        <SectionMessage appearance="warning" title="The AI reviewer could not run">
          <Text>Some decisions in scope were not judged. Treat this issue as unchecked, not as clear, and check again later.</Text>
        </SectionMessage>
      )}
      {shown.map((c) => (
        <ConflictCard key={c.id} c={c} onChange={() => load('getIssue')} />
      ))}
      {data.run && shown.length === 0 && data.run.status !== 'unavailable' && (
        <Text color="color.text.subtle">
          {data.run.decisionIds.length === 0
            ? 'No recorded decision covers this work.'
            : `Reviewed against ${data.run.decisionIds.join(', ')}. Nothing conflicts.`}
        </Text>
      )}
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
