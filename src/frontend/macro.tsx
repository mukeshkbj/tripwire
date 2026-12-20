import React from 'react';
import ForgeReconciler, {
  Box,
  Inline,
  Label,
  RequiredAsterisk,
  Select,
  Stack,
  Tag,
  TagGroup,
  Text,
  TextArea,
  Textfield,
  useConfig,
  xcss,
} from '@forge/react';
import { DecisionStatus, plainValue } from './shared';

type Config = Partial<Record<
  'id' | 'title' | 'rule' | 'rationale' | 'status' | 'owner' | 'reviewDate' | 'projects' | 'components' | 'labels' | 'fileGlobs' | 'dependencies' | 'keywords',
  string
>>;

const STATUSES = ['proposed', 'accepted', 'superseded', 'deprecated'] as const;

const card = xcss({
  borderColor: 'color.border',
  borderStyle: 'solid',
  borderWidth: 'border.width',
  borderLeftWidth: 'border.width.outline',
  borderLeftColor: 'color.border.brand',
  borderRadius: 'border.radius',
  padding: 'space.200',
});

const list = (s?: string) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);

function View() {
  const c = (useConfig() ?? {}) as Config;
  if (!c.rule) {
    return (
      <Box xcss={card}>
        <Text color="color.text.subtle">Edit this Tripwire Decision to add its id, rule and owner.</Text>
      </Box>
    );
  }
  const scope = [
    ...list(c.projects).map((v) => `project: ${v}`),
    ...list(c.components).map((v) => `component: ${v}`),
    ...list(c.labels).map((v) => `label: ${v}`),
    ...list(c.dependencies).map((v) => `dependency: ${v}`),
    ...list(c.fileGlobs).map((v) => `path: ${v}`),
    ...list(c.keywords).map((v) => `keyword: ${v}`),
  ];
  const raw = plainValue(c.status);
  const status = (STATUSES as readonly string[]).includes(raw) ? (raw as (typeof STATUSES)[number]) : 'proposed';
  const tracked = Boolean(c.id && c.title && c.owner);
  return (
    <Box xcss={card}>
      <Stack space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <DecisionStatus status={status} />
          <Text weight="bold">
            {c.id ? `${c.id} · ` : ''}
            {c.title}
          </Text>
        </Inline>
        <Text size="large">{c.rule}</Text>
        {c.rationale && <Text color="color.text.subtle">Why: {c.rationale}</Text>}
        {!tracked && (
          <Text color="color.text.warning">Not tracked by Tripwire yet: add an id, a title and an owner.</Text>
        )}
        {scope.length > 0 && (
          <TagGroup>
            {scope.map((s) => (
              <Tag key={s} text={s} />
            ))}
          </TagGroup>
        )}
        <Text size="small" color="color.text.subtle">
          Owner: {c.owner || 'unassigned'}
          {c.reviewDate ? ` · Review by ${c.reviewDate}` : ''}
        </Text>
      </Stack>
    </Box>
  );
}

function Field({ name, label, required, hint, area }: { name: keyof Config; label: string; required?: boolean; hint?: string; area?: boolean }) {
  return (
    <Stack space="space.050">
      <Label labelFor={name}>
        {label}
        {required && <RequiredAsterisk />}
      </Label>
      {area ? <TextArea id={name} name={name} /> : <Textfield id={name} name={name} placeholder={hint} />}
    </Stack>
  );
}

function Config() {
  return (
    <Stack space="space.150">
      <Field name="id" label="Decision id" required hint="DEC-11" />
      <Field name="title" label="Title" required />
      <Field name="rule" label="Rule (one sentence)" required area />
      <Field name="rationale" label="Why" area />
      <Stack space="space.050">
        <Label labelFor="status">Status</Label>
        <Select id="status" name="status" options={STATUSES.map((s) => ({ label: s, value: s }))} />
        <Text size="small" color="color.text.subtle">Proposed decisions are not enforced until someone accepts them.</Text>
      </Stack>
      <Field name="owner" label="Owner" required />
      <Field name="reviewDate" label="Review date" hint="2027-06-30" />
      <Text weight="semibold">Scope (comma-separated; leave all empty to apply everywhere)</Text>
      <Field name="projects" label="Jira projects" hint="PAY, PLAT" />
      <Field name="components" label="Components" />
      <Field name="labels" label="Labels" />
      <Field name="dependencies" label="Dependencies" hint="redis, mongodb" />
      <Field name="fileGlobs" label="File paths" hint="services/payments/**" />
      <Field name="keywords" label="Keywords" hint="cache, datastore" />
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <View />
  </React.StrictMode>
);
ForgeReconciler.addConfig(<Config />);
