import { model, Schema, type Types } from 'mongoose';
import {
  MEETING_KINDS,
  ROOM_TYPES,
  TERMS,
  TIME_PATTERN,
  type CourseMeeting,
  type Period,
  type RoomType,
  type Term,
} from '@ums/shared';

interface Archivable {
  _id: Types.ObjectId;
  isArchived: boolean;
}

export interface Department extends Archivable {
  name: string;
  short: string;
  idCode: string | null;
}

export interface Program extends Archivable {
  name: string;
  department: Types.ObjectId;
  totalCredits: number;
}

export interface Cohort extends Archivable {
  program: Types.ObjectId;
  batch: number;
  label: string;
  size: number;
}

export interface Course extends Archivable {
  code: string;
  title: string;
  credits: number;
  department: Types.ObjectId;
  prerequisites: Types.ObjectId[];
  meetings: CourseMeeting[];
}

export interface Room extends Archivable {
  name: string;
  type: RoomType;
  capacity: number;
}

export interface Semester extends Archivable {
  name: string;
  term: Term;
  year: number;
  startDate: Date;
  endDate: Date;
  registrationOpensAt: Date | null;
  registrationClosesAt: Date | null;
  maxCredits: number;
  workingDays: number[];
  periods: Period[];
  isActive: boolean;
  /** Grows with every change of the exam schedule, so parallel changes conflict. */
  examRevision: number;
}

const isArchived = { type: Boolean, default: false, index: true };
const options = { timestamps: true };

const departmentSchema = new Schema<Department>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    short: { type: String, required: true, unique: true, trim: true, uppercase: true },
    idCode: { type: String, default: null, match: /^\d{3}$/ },
    isArchived,
  },
  options,
);
// Two departments cannot share a code, but many can still have none.
departmentSchema.index({ idCode: 1 }, { unique: true, partialFilterExpression: { idCode: { $type: 'string' } } });

const programSchema = new Schema<Program>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    totalCredits: { type: Number, required: true, min: 1 },
    isArchived,
  },
  options,
);

const cohortSchema = new Schema<Cohort>(
  {
    program: { type: Schema.Types.ObjectId, ref: 'Program', required: true, index: true },
    batch: { type: Number, required: true, min: 1 },
    label: { type: String, required: true, unique: true, trim: true, uppercase: true },
    size: { type: Number, required: true, min: 1 },
    isArchived,
  },
  options,
);

const courseSchema = new Schema<Course>(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 0.5 },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    prerequisites: { type: [{ type: Schema.Types.ObjectId, ref: 'Course' }], default: [] },
    meetings: {
      type: [
        new Schema<CourseMeeting>(
          {
            kind: { type: String, enum: MEETING_KINDS, required: true },
            perWeek: { type: Number, required: true, min: 1 },
            length: { type: Number, required: true, min: 1 },
            roomType: { type: String, enum: ROOM_TYPES, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    isArchived,
  },
  options,
);

const roomSchema = new Schema<Room>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ROOM_TYPES, required: true },
    capacity: { type: Number, required: true, min: 1 },
    isArchived,
  },
  options,
);

const semesterSchema = new Schema<Semester>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    term: { type: String, enum: TERMS, required: true },
    year: { type: Number, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    registrationOpensAt: { type: Date, default: null },
    registrationClosesAt: { type: Date, default: null },
    maxCredits: { type: Number, required: true, min: 1 },
    workingDays: { type: [Number], required: true },
    periods: {
      type: [
        new Schema<Period>(
          {
            start: { type: String, required: true, match: TIME_PATTERN },
            end: { type: String, required: true, match: TIME_PATTERN },
          },
          { _id: false },
        ),
      ],
      required: true,
    },
    isActive: { type: Boolean, default: false },
    examRevision: { type: Number, default: 0 },
    isArchived,
  },
  options,
);
// The database itself allows only one active semester.
semesterSchema.index({ isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

export const DepartmentModel = model<Department>('Department', departmentSchema);
export const ProgramModel = model<Program>('Program', programSchema);
export const CohortModel = model<Cohort>('Cohort', cohortSchema);
export const CourseModel = model<Course>('Course', courseSchema);
export const RoomModel = model<Room>('Room', roomSchema);
export const SemesterModel = model<Semester>('Semester', semesterSchema);
