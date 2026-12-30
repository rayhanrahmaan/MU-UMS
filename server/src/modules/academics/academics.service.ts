import type { Types } from 'mongoose';
import {
  hasBreakAfter,
  type CohortDto,
  type CourseDto,
  type DepartmentDto,
  type ProgramDto,
  type Ref,
  type RoomDto,
  type SemesterDto,
  type SetupSummaryDto,
  type Term,
} from '@ums/shared';
import { inTransaction } from '../../config/db';
import { conflict, invalidField, notFound } from '../../utils/errors';
import { isRoomUsed, isSectionPlaced, isSemesterPlanned } from '../routine/routine.usage';
import { SectionModel } from '../sections/section.model';
import { StudentModel } from '../users/student.model';
import { TeacherModel } from '../users/teacher.model';
import {
  CohortModel,
  CourseModel,
  DepartmentModel,
  ProgramModel,
  RoomModel,
  SemesterModel,
  type Cohort,
  type Course,
  type Department,
  type Program,
  type Room,
  type Semester,
} from './academics.models';
import * as schemas from './academics.schema';
import { createResource, requireActive, type Resource } from './resource';

type WithDepartment<T> = Omit<T, 'department'> & { department: Department };

const idOf = (doc: { _id: Types.ObjectId }) => doc._id.toString();
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const departmentRef = (department: Department): Ref => ({ id: idOf(department), label: department.short });

const departments = createResource({
  label: 'Department',
  model: DepartmentModel,
  schema: schemas.departmentSchema,
  searchFields: ['name', 'short', 'idCode'],
  sort: { name: 1 },
  optionLabel: (doc: Department) => `${doc.short} - ${doc.name}`,
  toDto: (doc: Department): DepartmentDto => ({
    id: idOf(doc),
    name: doc.name,
    short: doc.short,
    idCode: doc.idCode,
    isArchived: doc.isArchived,
  }),
  async prepare(input, id) {
    if (!id) return;
    const current = await DepartmentModel.findById(id).lean();
    if (!current?.idCode || current.idCode === input.idCode) return;
    // Student IDs contain this code, so it is fixed once students use it.
    const programs = await ProgramModel.distinct('_id', { department: id });
    if (await StudentModel.exists({ program: { $in: programs } })) {
      throw invalidField('idCode', 'Students already use this code in their IDs, so it cannot change');
    }
  },
  dependents: [
    { model: () => ProgramModel, field: 'department', label: 'programs' },
    { model: () => CourseModel, field: 'department', label: 'courses' },
  ],
});

const programs = createResource({
  label: 'Program',
  model: ProgramModel,
  schema: schemas.programSchema,
  searchFields: ['name'],
  sort: { name: 1 },
  populate: [{ path: 'department' }],
  optionLabel: (doc: Program) => doc.name,
  toDto: (doc: WithDepartment<Program>): ProgramDto => ({
    id: idOf(doc),
    name: doc.name,
    department: departmentRef(doc.department),
    totalCredits: doc.totalCredits,
    isArchived: doc.isArchived,
  }),
  async prepare(input, id) {
    await requireActive(DepartmentModel, input.department, 'department', 'department');
    if (!id) return;
    const current = await ProgramModel.findById(id).lean();
    const isMoving = current && current.department.toString() !== input.department;
    if (isMoving && (await StudentModel.exists({ program: id }))) {
      throw invalidField('department', 'This program has students, so its department cannot change');
    }
  },
  dependents: [{ model: () => CohortModel, field: 'program', label: 'Batch-Sections' }],
});

const cohorts = createResource({
  label: 'Batch-Section',
  model: CohortModel,
  schema: schemas.cohortSchema,
  searchFields: ['label'],
  sort: { label: 1 },
  populate: [{ path: 'program' }],
  optionLabel: (doc: Cohort) => doc.label,
  toDto: (doc: Omit<Cohort, 'program'> & { program: Program }): CohortDto => ({
    id: idOf(doc),
    program: { id: idOf(doc.program), label: doc.program.name },
    batch: doc.batch,
    label: doc.label,
    size: doc.size,
    isArchived: doc.isArchived,
  }),
  async prepare(input, id) {
    await requireActive(ProgramModel, input.program, 'program', 'program');
    if (!id) return;
    const current = await CohortModel.findById(id).lean();
    const isMoving = current && current.program.toString() !== input.program;
    if (isMoving && (await StudentModel.exists({ cohort: id }))) {
      throw invalidField('program', 'This Batch-Section has students, so its program cannot change');
    }
  },
  dependents: [{ model: () => SectionModel, field: 'cohort', label: 'sections' }],
});

/** Follows prerequisites upwards. Finds a chain that leads back to the course. */
async function leadsBackTo(courseId: string, start: string[]): Promise<boolean> {
  const seen = new Set<string>();
  let level = start;
  while (level.length > 0) {
    if (level.includes(courseId)) return true;
    level.forEach((id) => seen.add(id));
    const docs = await CourseModel.find({ _id: { $in: level } }, 'prerequisites').lean();
    level = docs.flatMap((doc) => doc.prerequisites.map(String)).filter((id) => !seen.has(id));
  }
  return false;
}

const courses = createResource({
  label: 'Course',
  model: CourseModel,
  schema: schemas.courseSchema,
  searchFields: ['code', 'title'],
  sort: { code: 1 },
  populate: [{ path: 'department' }, { path: 'prerequisites', select: 'code' }],
  optionLabel: (doc: Course) => `${doc.code} - ${doc.title}`,
  toDto: (
    doc: WithDepartment<Omit<Course, 'prerequisites'>> & { prerequisites: { _id: Types.ObjectId; code: string }[] },
  ): CourseDto => ({
    id: idOf(doc),
    code: doc.code,
    title: doc.title,
    credits: doc.credits,
    department: departmentRef(doc.department),
    prerequisites: doc.prerequisites.map((item) => ({ id: idOf(item), label: item.code })),
    meetings: doc.meetings.map(({ kind, perWeek, length, roomType }) => ({ kind, perWeek, length, roomType })),
    isArchived: doc.isArchived,
  }),
  async prepare(input, id) {
    await requireActive(DepartmentModel, input.department, 'department', 'department');
    if (id) {
      const current = await CourseModel.findById(id).lean();
      const before = current?.meetings.map(({ kind, perWeek, length, roomType }) => ({ kind, perWeek, length, roomType }));
      const isNewPlan = JSON.stringify(before) !== JSON.stringify(input.meetings);
      if (isNewPlan && (await isSectionPlaced(await SectionModel.distinct('_id', { course: id })))) {
        throw invalidField('meetings', 'A routine uses these classes. Remove them there before you change this');
      }
    }
    if (input.prerequisites.length === 0) return;
    const found = await CourseModel.countDocuments({ _id: { $in: input.prerequisites } });
    if (found !== input.prerequisites.length) throw invalidField('prerequisites', 'Choose courses that exist');
    if (id && (await leadsBackTo(id, input.prerequisites))) {
      throw invalidField('prerequisites', 'These prerequisites lead back to this course');
    }
  },
  dependents: [
    { model: () => CourseModel, field: 'prerequisites', label: 'follow-up courses' },
    { model: () => SectionModel, field: 'course', label: 'sections' },
  ],
});

const rooms = createResource({
  label: 'Room',
  model: RoomModel,
  schema: schemas.roomSchema,
  searchFields: ['name'],
  sort: { name: 1 },
  optionLabel: (doc: Room) => doc.name,
  async beforeArchive(doc: Room) {
    if (await isRoomUsed(doc._id)) throw conflict('A routine uses this room. Move its classes first');
  },
  toDto: (doc: Room): RoomDto => ({
    id: idOf(doc),
    name: doc.name,
    type: doc.type,
    capacity: doc.capacity,
    isArchived: doc.isArchived,
  }),
});

const toSemesterDto = (doc: Semester): SemesterDto => ({
  id: idOf(doc),
  name: doc.name,
  term: doc.term,
  year: doc.year,
  startDate: isoDay(doc.startDate),
  endDate: isoDay(doc.endDate),
  registrationOpensAt: doc.registrationOpensAt?.toISOString() ?? null,
  registrationClosesAt: doc.registrationClosesAt?.toISOString() ?? null,
  maxCredits: doc.maxCredits,
  workingDays: doc.workingDays,
  periods: doc.periods.map(({ start, end }) => ({ start, end })),
  isActive: doc.isActive,
  isArchived: doc.isArchived,
});

export const semesterName = (term: Term, year: number) => `${term[0]!.toUpperCase()}${term.slice(1)} ${year}`;

type Slots = Pick<Semester, 'workingDays' | 'periods'>;
const slotShape = ({ workingDays, periods }: Slots) =>
  JSON.stringify([workingDays, periods.map((_, index) => hasBreakAfter(periods, index))]);
/** True when every class of a routine would still fit after the change. */
const hasSameSlots = (a: Slots, b: Slots) => slotShape(a) === slotShape(b);

const semesters = createResource({
  label: 'Semester',
  model: SemesterModel,
  schema: schemas.semesterSchema,
  searchFields: ['name'],
  sort: { startDate: -1 },
  optionLabel: (doc: Semester) => doc.name,
  toDto: toSemesterDto,
  async prepare(input, id) {
    const current = id ? await SemesterModel.findById(id).lean() : null;
    if (current && !hasSameSlots(current, input) && (await isSemesterPlanned(current._id))) {
      const isNewDays = current.workingDays.join() !== input.workingDays.join();
      throw invalidField(
        isNewDays ? 'workingDays' : 'periods',
        'This semester has a routine. You can change period times, but not the days, the number of periods or the break',
      );
    }
    return { name: semesterName(input.term, input.year) };
  },
  beforeArchive(doc: Semester) {
    if (doc.isActive) throw conflict('Activate another semester before you archive this one');
  },
});

export const resources = {
  departments,
  programs,
  cohorts,
  courses,
  rooms,
  semesters,
} as unknown as Record<'departments' | 'programs' | 'cohorts' | 'courses' | 'rooms' | 'semesters', Resource>;

export async function getActiveSemester(): Promise<SemesterDto | null> {
  const semester = await SemesterModel.findOne({ isActive: true }).lean<Semester>();
  return semester ? toSemesterDto(semester) : null;
}

export async function setRegistrationWindow(id: string, input: schemas.RegistrationWindowInput): Promise<SemesterDto> {
  const semester = await SemesterModel.findOneAndUpdate(
    { _id: id, isArchived: false },
    { $set: input },
    { returnDocument: 'after', runValidators: true },
  ).lean<Semester>();
  if (!semester) throw notFound('Semester');
  return toSemesterDto(semester);
}

export async function activateSemester(id: string): Promise<SemesterDto> {
  return inTransaction(async (session) => {
    const semester = await SemesterModel.findOne({ _id: id, isArchived: false }).session(session);
    if (!semester) throw notFound('Semester');
    await SemesterModel.updateMany({ isActive: true, _id: { $ne: id } }, { isActive: false }, { session });
    semester.isActive = true;
    await semester.save({ session });
    return toSemesterDto(semester.toObject());
  });
}

export async function getSetupSummary(): Promise<SetupSummaryDto> {
  const active = { isArchived: false };
  const [departmentCount, withoutCode, programCount, cohortCount, courseCount, roomCount, students, teachers, semester] =
    await Promise.all([
      DepartmentModel.countDocuments(active),
      DepartmentModel.countDocuments({ ...active, idCode: null }),
      ProgramModel.countDocuments(active),
      CohortModel.countDocuments(active),
      CourseModel.countDocuments(active),
      RoomModel.countDocuments(active),
      StudentModel.estimatedDocumentCount(),
      TeacherModel.estimatedDocumentCount(),
      SemesterModel.findOne({ isActive: true }, 'name').lean(),
    ]);
  return {
    departments: departmentCount,
    departmentsWithoutIdCode: withoutCode,
    programs: programCount,
    cohorts: cohortCount,
    courses: courseCount,
    rooms: roomCount,
    students,
    teachers,
    activeSemester: semester?.name ?? null,
  };
}
