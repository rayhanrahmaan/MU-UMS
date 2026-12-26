import { model, Schema, type Types } from 'mongoose';
import { SESSION_STATUSES, type SessionStatus } from '@ums/shared';

export interface AttendanceSession {
  _id: Types.ObjectId;
  section: Types.ObjectId;
  /** Calendar date on campus. A string has no time zone that could move it to another day. */
  date: string;
  startPeriod: number;
  status: SessionStatus;
  /** Signs the QR tokens of this session. */
  secret: string;
  isExtra: boolean;
  openedAt: Date;
  autoCloseAt: Date;
  closedAt: Date | null;
}

const sessionSchema = new Schema<AttendanceSession>(
  {
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    startPeriod: { type: Number, required: true, min: 0 },
    status: { type: String, enum: SESSION_STATUSES, default: 'open' },
    // Never selected by default, so it cannot leak through a normal query.
    secret: { type: String, required: true, select: false },
    isExtra: { type: Boolean, default: false },
    openedAt: { type: Date, required: true },
    autoCloseAt: { type: Date, required: true },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
sessionSchema.index({ section: 1, date: 1, startPeriod: 1 }, { unique: true });
// A section has at most one open class at a time, also when two tabs start one together.
sessionSchema.index({ section: 1 }, { unique: true, partialFilterExpression: { status: 'open' } });
sessionSchema.index({ status: 1, autoCloseAt: 1 });

export const AttendanceSessionModel = model<AttendanceSession>('AttendanceSession', sessionSchema);
