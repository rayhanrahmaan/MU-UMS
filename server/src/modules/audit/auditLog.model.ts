import { model, Schema, type Types } from 'mongoose';
import { AUDIT_ACTIONS, type AuditAction, type AuditValue } from '@ums/shared';

export interface AuditLog {
  _id: Types.ObjectId;
  /** The user who made the change. */
  actor: Types.ObjectId;
  action: AuditAction;
  section: Types.ObjectId;
  /** Empty for a change of the whole section. */
  student: Types.ObjectId | null;
  /** The part of the marks, such as "Midterm". */
  part: string | null;
  before: AuditValue;
  after: AuditValue;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', default: null },
    part: { type: String, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
  },
  // Entries are only added. Nothing in the app changes or deletes them.
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ section: 1, createdAt: -1 });

export const AuditLogModel = model<AuditLog>('AuditLog', auditLogSchema);
