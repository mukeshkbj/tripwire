export type DecisionStatus = 'proposed' | 'accepted' | 'superseded' | 'deprecated';
export type Verdict = 'conflicts' | 'complies' | 'unclear';
export type ConflictStatus = 'open' | 'resolved' | 'excepted' | 'superseded';
export type TargetType = 'issue' | 'agent-call';

export interface Scope {
  projects?: string[];
  components?: string[];
  labels?: string[];
  fileGlobs?: string[];
  dependencies?: string[];
  keywords?: string[];
}

export interface Decision {
  id: string;
  title: string;
  rule: string;
  rationale?: string;
  status: DecisionStatus;
  owner: string;
  sourcePageId?: string;
  sourceUrl?: string;
  supersedes?: string;
  reviewDate?: string;
  version: number;
  scope: Scope;
  origin?: 'page' | 'app';
}

export interface ChangeSummary {
  targetType: TargetType;
  targetId: string;
  project?: string;
  components: string[];
  labels: string[];
  filePaths: string[];
  dependencies: string[];
  text: string;
}

export interface VerdictResult {
  verdict: Verdict;
  quote: string;
  clause?: string;
  confidence: 'high' | 'low';
  unavailable?: boolean;
}

export interface Conflict {
  id: string;
  decisionId: string;
  targetType: TargetType;
  targetId: string;
  verdict: 'conflicts' | 'unclear';
  evidence: string;
  status: ConflictStatus;
  why?: string;
  resolvedBy?: string;
}

export interface ExceptionRecord {
  conflictId: string;
  reason: string;
  requestedBy: string;
  approver?: string;
  expiry?: string;
}

export interface CheckRun {
  targetId: string;
  at: string;
  status: 'clear' | 'conflicts' | 'unclear' | 'unavailable' | 'no-applicable-decisions' | 'no-register';
  unavailableDecisionIds?: string[];
  decisionIds: string[];
}
