import { model, Schema, type Types } from 'mongoose';
import { STUDENT_ID_PATTERN } from '@ums/shared';

export interface Student {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  studentId: string;
  name: string;
  program: Types.ObjectId;
  cohort: Types.ObjectId;
  duesCleared: boolean;
}

const studentSchema = new Schema<Student>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    studentId: { type: String, required: true, unique: true, match: STUDENT_ID_PATTERN },
    name: { type: String, required: true, trim: true },
    program: { type: Schema.Types.ObjectId, ref: 'Program', required: true },
    cohort: { type: Schema.Types.ObjectId, ref: 'Cohort', required: true, index: true },
    duesCleared: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const StudentModel = model<Student>('Student', studentSchema);
