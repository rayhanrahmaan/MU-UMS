import { model, Schema, type Types } from 'mongoose';

export interface Teacher {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  employeeId: string;
  name: string;
  department: Types.ObjectId;
  /** Slot keys such as "0-1": day 0 (Sunday), period index 1. */
  unavailableSlots: string[];
  maxPeriodsPerDay: number;
}

const teacherSchema = new Schema<Teacher>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    unavailableSlots: { type: [{ type: String, match: /^[0-6]-\d{1,2}$/ }], default: [] },
    maxPeriodsPerDay: { type: Number, default: 4, min: 1, max: 12 },
  },
  { timestamps: true },
);

export const TeacherModel = model<Teacher>('Teacher', teacherSchema);
