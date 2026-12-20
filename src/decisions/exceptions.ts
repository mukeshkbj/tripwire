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

/** An exception end date must be a real calendar date, today (YYYY-MM-DD) or later. */
export function checkExpiry(expiry: string, today: string): string | null {
  if (!expiry) return null;
  const m = expiry.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  if (!date || date.toISOString().slice(0, 10) !== expiry) return 'The end date must be a date like 2027-03-31.';
  if (expiry < today) return 'The end date is in the past.';
  return null;
}
