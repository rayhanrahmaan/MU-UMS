export const AUDIT_ACTIONS = [
  'marks.change',
  'results.status',
  'transcript.issue',
  'transcript.revoke',
  'transcript.supersede',
  'dues.change',
  'account.create',
  'account.code',
  'account.activate',
  'account.deactivate',
  'account.reactivate',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** A mark, a result status, or null for an empty mark. */
export type AuditValue = number | string | null;

export interface AuditEntryDto {
  id: string;
  /** Name of the user who made the change. */
  actor: string;
  action: AuditAction;
  student: { studentId: string; name: string } | null;
  part: string | null;
  /** Another name of the thing that changed, such as the serial of a transcript. */
  subject: string | null;
  before: AuditValue;
  after: AuditValue;
  at: string;
}
