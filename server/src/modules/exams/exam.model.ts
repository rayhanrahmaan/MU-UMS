import { model, Schema, type Types } from 'mongoose';
import { TIME_PATTERN } from '@ums/shared';

export interface Exam {
  _id: Types.ObjectId;
  semester: Types.ObjectId;
  section: Types.ObjectId;
  /** Calendar date on campus, such as 2027-05-09. */
  date: string;
  start: string;
  end: string;
  room: Types.ObjectId;
}

const examSchema = new Schema<Exam>(
  {
    semester: { type: Schema.Types.ObjectId, ref: 'Semester', required: true },
    // A section has one exam.
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true, unique: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    start: { type: String, required: true, match: TIME_PATTERN },
    end: { type: String, required: true, match: TIME_PATTERN },
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  },
  { timestamps: true },
);
examSchema.index({ semester: 1, date: 1 });

export const ExamModel = model<Exam>('Exam', examSchema);
