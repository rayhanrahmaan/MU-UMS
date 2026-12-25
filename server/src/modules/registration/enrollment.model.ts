import { model, Schema, type Types } from 'mongoose';
import { ENROLLMENT_STATUSES, type EnrollmentStatus } from '@ums/shared';

export interface EnrollmentMark {
  /** Name of the part in the mark distribution of the section. */
  name: string;
  score: number;
}

export interface Enrollment {
  _id: Types.ObjectId;
  student: Types.ObjectId;
  section: Types.ObjectId;
  course: Types.ObjectId;
  semester: Types.ObjectId;
  /** Copied from the course, so a later change of the course does not change old results. */
  credits: number;
  status: EnrollmentStatus;
  marks: EnrollmentMark[];
  total: number | null;
  grade: string | null;
  gradePoint: number | null;
}

const enrollmentSchema = new Schema<Enrollment>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    section: { type: Schema.Types.ObjectId, ref: 'Section', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    semester: { type: Schema.Types.ObjectId, ref: 'Semester', required: true, index: true },
    credits: { type: Number, required: true },
    status: { type: String, enum: ENROLLMENT_STATUSES, default: 'enrolled' },
    marks: {
      type: [
        new Schema<EnrollmentMark>(
          { name: { type: String, required: true }, score: { type: Number, required: true, min: 0 } },
          { _id: false },
        ),
      ],
      default: [],
    },
    total: { type: Number, default: null },
    grade: { type: String, default: null },
    gradePoint: { type: Number, default: null },
  },
  { timestamps: true },
);
// A course can be taken once per semester. Dropping and registering again reuses the same record.
enrollmentSchema.index({ student: 1, course: 1, semester: 1 }, { unique: true });

export const EnrollmentModel = model<Enrollment>('Enrollment', enrollmentSchema);
