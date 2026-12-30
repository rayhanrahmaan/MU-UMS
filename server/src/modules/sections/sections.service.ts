import type { Types } from 'mongoose';
import type { Page, Ref, SectionDto } from '@ums/shared';
import { AppError, conflict, invalidField, notFound } from '../../utils/errors';
import { escapeRegex } from '../../utils/validation';
import { CohortModel, CourseModel, SemesterModel } from '../academics/academics.models';
import { requireActive } from '../academics/resource';
import { ExamModel } from '../exams/exam.model';
import { EnrollmentModel } from '../registration/enrollment.model';
import { isSectionPlaced } from '../routine/routine.usage';
import { TeacherModel } from '../users/teacher.model';
import type { User } from '../users/user.model';
import { SectionModel, type Section } from './section.model';
import type { CreateSectionInput, ListSectionsQuery, UpdateSectionInput } from './sections.schema';

interface SectionWithRefs extends Omit<Section, 'course' | 'semester' | 'teacher' | 'cohort'> {
  course: { _id: Types.ObjectId; code: string; title: string; credits: number };
  semester: { _id: Types.ObjectId; name: string };
  teacher: { _id: Types.ObjectId; name: string };
  cohort: { _id: Types.ObjectId; label: string } | null;
}

const populate = [
  { path: 'course', select: 'code title credits' },
  { path: 'semester', select: 'name' },
  { path: 'teacher', select: 'name' },
  { path: 'cohort', select: 'label' },
];

const toDto = (doc: SectionWithRefs): SectionDto => ({
  id: doc._id.toString(),
  course: {
    id: doc.course._id.toString(),
    label: doc.course.code,
    title: doc.course.title,
    credits: doc.course.credits,
  },
  semester: { id: doc.semester._id.toString(), label: doc.semester.name },
  label: doc.label,
  teacher: { id: doc.teacher._id.toString(), label: doc.teacher.name },
  cohort: doc.cohort && { id: doc.cohort._id.toString(), label: doc.cohort.label },
  capacity: doc.capacity,
  enrolledCount: doc.enrolledCount,
  markDistribution: doc.markDistribution.map(({ name, max }) => ({ name, max })),
  resultStatus: doc.resultStatus,
  isArchived: doc.isArchived,
});

async function findOne(id: string | Types.ObjectId): Promise<SectionDto> {
  const doc = await SectionModel.findById(id).populate(populate).lean<SectionWithRefs>();
  if (!doc) throw notFound('Section');
  return toDto(doc);
}

export async function listSections(query: ListSectionsQuery): Promise<Page<SectionDto>> {
  const { semester, cohort, archived, search, page, pageSize } = query;
  const filter: Record<string, unknown> = { semester, isArchived: archived };
  if (cohort) filter.cohort = cohort;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    const [courses, teachers] = await Promise.all([
      CourseModel.distinct('_id', { $or: [{ code: pattern }, { title: pattern }] }),
      TeacherModel.distinct('_id', { name: pattern }),
    ]);
    filter.$or = [{ course: { $in: courses } }, { teacher: { $in: teachers } }];
  }
  const [docs, total] = await Promise.all([
    SectionModel.find(filter)
      .sort({ course: 1, label: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate(populate)
      .lean<SectionWithRefs[]>(),
    SectionModel.countDocuments(filter),
  ]);
  return { items: docs.map(toDto), total, page, pageSize };
}

/** The sections of the signed-in teacher in the active semester. */
export async function listOwnSections(user: Types.ObjectId): Promise<SectionDto[]> {
  const [teacher, semester] = await Promise.all([
    TeacherModel.findOne({ user }, '_id').lean(),
    SemesterModel.findOne({ isActive: true }, '_id').lean(),
  ]);
  if (!teacher) throw notFound('Teacher record');
  if (!semester) return [];
  const docs = await SectionModel.find({ teacher: teacher._id, semester: semester._id, isArchived: false })
    .populate(populate)
    .lean<SectionWithRefs[]>();
  return docs
    .map(toDto)
    .sort((a, b) => a.course.label.localeCompare(b.course.label) || a.label.localeCompare(b.label));
}

/** Teachers with an active account, for select boxes. */
export async function teacherOptions(): Promise<Ref[]> {
  const teachers = await TeacherModel.find()
    .sort({ name: 1 })
    .populate('user', 'isActive')
    .lean<{ _id: Types.ObjectId; name: string; employeeId: string; user: Pick<User, 'isActive'> | null }[]>();
  return teachers
    .filter((teacher) => teacher.user?.isActive)
    .map((teacher) => ({ id: teacher._id.toString(), label: `${teacher.name} (${teacher.employeeId})` }));
}

async function checkRefs({ teacher, cohort }: UpdateSectionInput) {
  if (!(await TeacherModel.exists({ _id: teacher }))) throw invalidField('teacher', 'Choose a teacher that exists');
  if (cohort) await requireActive(CohortModel, cohort, 'cohort', 'Batch-Section');
}

/** The unique index reports its first field, so the message is written here. */
function explainDuplicate(error: unknown): never {
  if ((error as { code?: unknown }).code === 11000) {
    const message = 'This course already has a section with this label';
    throw new AppError(409, 'DUPLICATE', message, [{ path: 'label', message }]);
  }
  throw error;
}

export async function createSection(input: CreateSectionInput): Promise<SectionDto> {
  await requireActive(SemesterModel, input.semester, 'semester', 'semester');
  await requireActive(CourseModel, input.course, 'course', 'course');
  await checkRefs(input);
  const section = await SectionModel.create(input).catch(explainDuplicate);
  return findOne(section._id);
}

export async function updateSection(id: string, input: UpdateSectionInput): Promise<SectionDto> {
  const current = await SectionModel.findById(id).lean();
  if (!current) throw notFound('Section');
  await checkRefs(input);

  const isMoving = String(current.teacher) !== input.teacher || String(current.cohort ?? '') !== (input.cohort ?? '');
  const isGrowing = input.capacity > current.capacity;
  if ((isMoving || isGrowing) && (await isSectionPlaced([current._id]))) {
    throw conflict(
      'This section has classes in a routine. Remove them there before you change its teacher or Batch-Section, or raise its capacity',
    );
  }

  // The exam was checked for clashes with this cohort and for enough seats.
  const isNewCohort = String(current.cohort ?? '') !== (input.cohort ?? '');
  if ((isNewCohort || isGrowing) && (await ExamModel.exists({ section: current._id }))) {
    throw conflict('This section has an exam. Remove the exam before you change the Batch-Section or raise the capacity');
  }

  const isNewDistribution =
    JSON.stringify(input.markDistribution) !==
    JSON.stringify(current.markDistribution.map(({ name, max }) => ({ name, max })));
  if (isNewDistribution && current.resultStatus !== 'draft') {
    throw invalidField('markDistribution', 'The marks are submitted, so the parts cannot change');
  }

  if (isNewDistribution && (await EnrollmentModel.exists({ section: current._id, 'marks.0': { $exists: true } }))) {
    throw invalidField('markDistribution', 'Marks are entered already, so the parts cannot change');
  }

  // The filter compares with the live count, so a registration at the same moment cannot slip through.
  const result = await SectionModel.updateOne(
    { _id: id, enrolledCount: { $lte: input.capacity } },
    { $set: input },
    { runValidators: true },
  ).catch(explainDuplicate);
  if (result.matchedCount === 0) {
    throw invalidField('capacity', 'More students are registered than this capacity allows');
  }
  return findOne(id);
}

export async function setSectionArchived(id: string, isArchived: boolean): Promise<SectionDto> {
  if (isArchived && (await isSectionPlaced([id]))) {
    throw conflict('This section has classes in a routine. Remove them there first');
  }
  const filter = isArchived ? { _id: id, enrolledCount: 0 } : { _id: id };
  const result = await SectionModel.updateOne(filter, { $set: { isArchived } });
  if (result.matchedCount === 0) {
    if (await SectionModel.exists({ _id: id })) throw conflict('Students are registered in this section');
    throw notFound('Section');
  }
  return findOne(id);
}
