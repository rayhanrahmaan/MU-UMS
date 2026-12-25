import { model, Schema, type Types } from 'mongoose';

export interface RoutineEntry {
  _id: Types.ObjectId;
  routine: Types.ObjectId;
  section: Types.ObjectId;
  /** Position in `course.meetings`. It tells which weekly class this entry fills. */
  meetingIndex: number;
  /** Copied from the section, because the unique indexes need them here. */
  teacher: Types.ObjectId;
  cohort: Types.ObjectId | null;
  room: Types.ObjectId;
  day: number;
  startPeriod: number;
  length: number;
  isLocked: boolean;
  /** One key per period, such as "0-1" for Sunday, second period. */
  slotKeys: string[];
}

const routineEntrySchema = new Schema<RoutineEntry>(
  {
    routine: { type: Schema.Types.ObjectId, ref: 'Routine', required: true },
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true, index: true },
    meetingIndex: { type: Number, required: true, min: 0 },
    teacher: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    cohort: { type: Schema.Types.ObjectId, ref: 'Cohort', default: null },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    day: { type: Number, required: true, min: 0, max: 6 },
    startPeriod: { type: Number, required: true, min: 0 },
    length: { type: Number, required: true, min: 1 },
    isLocked: { type: Boolean, default: false },
    slotKeys: { type: [String], required: true },
  },
  { timestamps: true },
);

// Each index covers every single period, so even two requests at the same moment cannot double-book.
routineEntrySchema.index({ routine: 1, teacher: 1, slotKeys: 1 }, { unique: true });
routineEntrySchema.index({ routine: 1, room: 1, slotKeys: 1 }, { unique: true });
routineEntrySchema.index(
  { routine: 1, cohort: 1, slotKeys: 1 },
  { unique: true, partialFilterExpression: { cohort: { $type: 'objectId' } } },
);

export const RoutineEntryModel = model<RoutineEntry>('RoutineEntry', routineEntrySchema);
