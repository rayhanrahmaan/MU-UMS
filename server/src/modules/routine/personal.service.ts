import type { Types } from 'mongoose';
import type { PersonalRoutineDto, WeeklyClass } from '@ums/shared';
import type { CurrentUser } from '../../middleware/auth';
import { notFound } from '../../utils/errors';
import { SemesterModel, type Course, type Semester } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import { StudentModel } from '../users/student.model';
import { TeacherModel } from '../users/teacher.model';
import { RoutineModel } from './routine.model';
import { RoutineEntryModel, type RoutineEntry } from './routineEntry.model';

interface EntryWithRefs extends Omit<RoutineEntry, 'section' | 'teacher' | 'cohort' | 'room'> {
  section: { _id: Types.ObjectId; label: string; course: Pick<Course, 'code' | 'title' | 'meetings'> };
  teacher: { name: string };
  cohort: { label: string } | null;
  room: { name: string };
}

const toWeeklyClass = (entry: EntryWithRefs): WeeklyClass => ({
  id: entry._id.toString(),
  sectionId: entry.section._id.toString(),
  name: `${entry.section.course.code} ${entry.section.label}`,
  courseTitle: entry.section.course.title,
  kind: entry.section.course.meetings[entry.meetingIndex]?.kind ?? 'theory',
  teacher: entry.teacher.name,
  cohort: entry.cohort?.label ?? null,
  room: entry.room.name,
  day: entry.day,
  startPeriod: entry.startPeriod,
  length: entry.length,
});

/** Classes of the live routine of a semester. Returns null while no routine is live. */
export async function findLiveClasses(
  semester: Types.ObjectId,
  filter: Record<string, unknown> = {},
): Promise<WeeklyClass[] | null> {
  const routine = await RoutineModel.findOne({ semester, status: 'published' }, '_id').lean();
  if (!routine) return null;
  const entries = await RoutineEntryModel.find({ ...filter, routine: routine._id })
    .sort({ day: 1, startPeriod: 1 })
    .populate({ path: 'section', select: 'label course', populate: { path: 'course', select: 'code title meetings' } })
    .populate('teacher', 'name')
    .populate('cohort', 'label')
    .populate('room', 'name')
    .lean<EntryWithRefs[]>();
  return entries.map(toWeeklyClass);
}

/** Decides which classes belong to this user. */
async function ownFilter(
  user: CurrentUser,
  semester: Types.ObjectId,
): Promise<{ source: PersonalRoutineDto['source']; filter: object }> {
  if (user.role === 'teacher') {
    const teacher = await TeacherModel.findOne({ user: user.id }, '_id').lean();
    if (!teacher) throw notFound('Teacher record');
    return { source: 'teacher', filter: { teacher: teacher._id } };
  }
  const student = await StudentModel.findOne({ user: user.id }, 'cohort').lean();
  if (!student) throw notFound('Student record');
  const sections = await EnrollmentModel.distinct('section', { student: student._id, semester, status: 'enrolled' });
  return sections.length > 0
    ? { source: 'registered', filter: { section: { $in: sections } } }
    : { source: 'cohort', filter: { cohort: student.cohort } };
}

export async function getPersonalRoutine(user: CurrentUser): Promise<PersonalRoutineDto> {
  const semester = await SemesterModel.findOne({ isActive: true }).lean<Semester>();
  if (!semester) {
    return {
      semester: null,
      isPublished: false,
      source: user.role === 'teacher' ? 'teacher' : 'cohort',
      week: { workingDays: [], periods: [] },
      classes: [],
    };
  }
  const { source, filter } = await ownFilter(user, semester._id);
  const classes = await findLiveClasses(semester._id, { ...filter });
  return {
    semester: {
      name: semester.name,
      startDate: semester.startDate.toISOString().slice(0, 10),
      endDate: semester.endDate.toISOString().slice(0, 10),
    },
    isPublished: classes !== null,
    source,
    week: {
      workingDays: semester.workingDays,
      periods: semester.periods.map(({ start, end }) => ({ start, end })),
    },
    classes: classes ?? [],
  };
}
