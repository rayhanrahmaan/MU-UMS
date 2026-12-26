import { model, Schema, type Types } from 'mongoose';
import { AUDIT_ACTIONS, type AuditAction, type AuditValue } from '@ums/shared';

export interface AuditLog {
  _id: Types.ObjectId;
  /** The user who made the change. */
  actor: Types.ObjectId;
  action: AuditAction;
  /** Empty when the change does not belong to one section. */
  section: Types.ObjectId | null;
  /** Empty for a change of the whole section. */
  student: Types.ObjectId | null;
  /** The part of the marks, such as "Midterm". */
  part: string | null;
  /** Another name of the thing that changed, such as the serial of a transcript. */
  subject?: string | null;
  before: AuditValue;
  after: AuditValue;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    section: { type: Schema.Types.ObjectId, ref: 'Section', default: null },
    student: { type: Schema.Types.ObjectId, ref: 'Student', default: null },
    part: { type: String, default: null },
    subject: { type: String, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
  },
  // Entries are only added. Nothing in the app changes or deletes them.
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ section: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

export const AuditLogModel = model<AuditLog>('AuditLog', auditLogSchema);
