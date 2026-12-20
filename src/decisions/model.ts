export type DecisionStatus = 'proposed' | 'accepted' | 'superseded' | 'deprecated';
export type Verdict = 'conflicts' | 'complies' | 'unclear';
export type ConflictStatus = 'open' | 'changed' | 'excepted' | 'superseded';
export type TargetType = 'issue' | 'pr' | 'page' | 'agent-call';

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
}

export interface Conflict {
  id: string;
  decisionId: string;
  targetType: TargetType;
  targetId: string;
  verdict: 'conflicts' | 'unclear';
  evidence: string;
  status: ConflictStatus;
  resolvedBy?: string;
  reason?: string;
}

export interface ExceptionRecord {
  conflictId: string;
  approver: string;
  reason: string;
  expiry?: string;
}
