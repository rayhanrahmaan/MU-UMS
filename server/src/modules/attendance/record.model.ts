import { model, Schema, type Types } from 'mongoose';
import {
  ATTENDANCE_METHODS,
  ATTENDANCE_STATUSES,
  type AttendanceMethod,
  type AttendanceStatus,
} from '@ums/shared';

export interface AttendanceRecord {
  _id: Types.ObjectId;
  session: Types.ObjectId;
  student: Types.ObjectId;
  status: AttendanceStatus;
  method: AttendanceMethod;
  /** Set for a scan. It is different in every session, so it cannot follow a phone over time. */
  deviceHash: string | null;
  markedAt: Date;
}

const recordSchema = new Schema<AttendanceRecord>(
  {
    session: { type: Schema.Types.ObjectId, ref: 'AttendanceSession', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
    method: { type: String, enum: ATTENDANCE_METHODS, required: true },
    deviceHash: { type: String, default: null },
    markedAt: { type: Date, required: true },
  },
  { timestamps: true },
);
recordSchema.index({ session: 1, student: 1 }, { unique: true });
// One phone marks one student per class. Records without a phone are not part of the rule.
recordSchema.index(
  { session: 1, deviceHash: 1 },
  { unique: true, partialFilterExpression: { deviceHash: { $type: 'string' } } },
);

export const AttendanceRecordModel = model<AttendanceRecord>('AttendanceRecord', recordSchema);
