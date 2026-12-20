import React from 'react';
import { Lozenge } from '@forge/react';

export function ago(iso?: string | null): string {
  if (!iso) return 'never';
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** Macro config may hold a select value as { label, value }. */
export function plainValue(v: unknown): string {
  if (v && typeof v === 'object' && 'value' in v) return String((v as { value: unknown }).value);
  return v == null ? '' : String(v);
}

const DECISION_STATUS = {
  accepted: ['success', 'Accepted'],
  proposed: ['new', 'Proposed'],
  superseded: ['default', 'Superseded'],
  deprecated: ['default', 'Deprecated'],
} as const;

export function DecisionStatus({ status }: { status: keyof typeof DECISION_STATUS }) {
  const [appearance, label] = DECISION_STATUS[status] ?? DECISION_STATUS.proposed;
  return <Lozenge appearance={appearance}>{label}</Lozenge>;
}

const CONFLICT_STATUS = {
  open: ['removed', 'Open'],
  excepted: ['success', 'Exception approved'],
  resolved: ['default', 'Resolved'],
  superseded: ['default', 'Superseded'],
} as const;

export function ConflictStatus({ status, verdict }: { status: keyof typeof CONFLICT_STATUS; verdict?: string }) {
  if (status === 'open' && verdict === 'unclear') return <Lozenge appearance="moved">Needs a look</Lozenge>;
  const [appearance, label] = CONFLICT_STATUS[status] ?? CONFLICT_STATUS.open;
  return <Lozenge appearance={appearance}>{label}</Lozenge>;
}

export interface ExceptionView {
  reason: string;
  requestedBy: string;
  approver?: string;
  expiry?: string;
}

export interface ConflictView {
  id: string;
  decisionId: string;
  targetId: string;
  verdict: 'conflicts' | 'unclear';
  evidence: string;
  why?: string;
  status: keyof typeof CONFLICT_STATUS;
  title: string;
  rule: string;
  owner: string;
  link: string | null;
  exception: ExceptionView | null;
}
