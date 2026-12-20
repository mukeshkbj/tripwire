import type { Conflict, ExceptionRecord } from './model';

/** Excepted conflicts whose approved exception expired before `today` (YYYY-MM-DD), reopened. */
export function reopenExpired(conflicts: Conflict[], exceptions: ExceptionRecord[], today: string): Conflict[] {
  const expiry = new Map(
    exceptions.filter((e) => e.approver && e.expiry).map((e) => [e.conflictId, e.expiry as string])
  );
  return conflicts
    .filter((c) => c.status === 'excepted' && (expiry.get(c.id) ?? '9999-12-31') < today)
    .map((c) => ({ ...c, status: 'open' as const, resolvedBy: undefined }));
}
