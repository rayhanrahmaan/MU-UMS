import { model, Schema, type Types } from 'mongoose';
import { RESULT_STATUSES, type MarkPart, type ResultStatus } from '@ums/shared';

export interface Section {
  _id: Types.ObjectId;
  course: Types.ObjectId;
  semester: Types.ObjectId;
  label: string;
  teacher: Types.ObjectId;
  /** Empty for a section that is open to every cohort. */
  cohort: Types.ObjectId | null;
  capacity: number;
  /** Changes only together with an enrollment, inside one transaction. */
  enrolledCount: number;
  markDistribution: MarkPart[];
  resultStatus: ResultStatus;
  /** Grows with every change of marks or status and every issued transcript, so parallel changes conflict. */
  marksRevision: number;
  /** Grows when an exam at the same time is set, so a registration at that moment conflicts with it. */
  examRevision: number;
  isArchived: boolean;
}

const sectionSchema = new Schema<Section>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    semester: { type: Schema.Types.ObjectId, ref: 'Semester', required: true },
    label: { type: String, required: true, trim: true, uppercase: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true, index: true },
    cohort: { type: Schema.Types.ObjectId, ref: 'Cohort', default: null, index: true },
    capacity: { type: Number, required: true, min: 1 },
    enrolledCount: { type: Number, default: 0, min: 0 },
    markDistribution: {
      type: [
        new Schema<MarkPart>(
          { name: { type: String, required: true }, max: { type: Number, required: true, min: 1 } },
          { _id: false },
        ),
      ],
      required: true,
    },
    resultStatus: { type: String, enum: RESULT_STATUSES, default: 'draft' },
    marksRevision: { type: Number, default: 0 },
    examRevision: { type: Number, default: 0 },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);
sectionSchema.index({ semester: 1, course: 1, label: 1 }, { unique: true });

export const SectionModel = model<Section>('Section', sectionSchema);
