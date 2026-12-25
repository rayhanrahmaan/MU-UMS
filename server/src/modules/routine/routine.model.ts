import { model, Schema, type Types } from 'mongoose';
import { ROUTINE_STATUSES, type RoutineStatus } from '@ums/shared';

export interface Routine {
  _id: Types.ObjectId;
  semester: Types.ObjectId;
  status: RoutineStatus;
  /** Grows with every change. Two edits at the same moment conflict on it, so one waits for the other. */
  revision: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const routineSchema = new Schema<Routine>(
  {
    semester: { type: Schema.Types.ObjectId, ref: 'Semester', required: true },
    status: { type: String, enum: ROUTINE_STATUSES, default: 'draft' },
    revision: { type: Number, default: 1 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
routineSchema.index({ semester: 1, createdAt: -1 });
// The database itself allows only one published routine per semester.
routineSchema.index({ semester: 1 }, { unique: true, partialFilterExpression: { status: 'published' } });

export const RoutineModel = model<Routine>('Routine', routineSchema);
