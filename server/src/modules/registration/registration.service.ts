import type { ClientSession, Types } from 'mongoose';
import { windowState, type RegistrationCourse, type RegistrationDto, type WeeklyClass } from '@ums/shared';
import { notFound } from '../../utils/errors';
import { SemesterModel, type Semester } from '../academics/academics.models';
import { ExamModel } from '../exams/exam.model';
import { findLiveClasses } from '../routine/personal.service';
import { SectionModel } from '../sections/section.model';
import { StudentModel } from '../users/student.model';
import { EnrollmentModel } from './enrollment.model';
import { findBlock, usedCredits, type OfferedSection, type RuleContext } from './registration.rules';

/** Everything on offer in the active semester. It is the same for every student. */
export async function loadOffer() {
  const semester = await SemesterModel.findOne({ isActive: true }).lean<Semester>();
  if (!semester) return null;
  const [sections, classes] = await Promise.all([
    SectionModel.find({ semester: semester._id, isArchived: false })
      .populate({
        path: 'course',
        select: 'code title credits prerequisites',
        populate: { path: 'prerequisites', select: 'code' },
      })
      .populate('teacher', 'name')
      .populate('cohort', 'label')
      .lean<OfferedSection[]>(),
    findLiveClasses(semester._id),
  ]);
  const classesBySection = new Map<string, WeeklyClass[]>();
  for (const item of classes ?? []) {
    classesBySection.set(item.sectionId, [...(classesBySection.get(item.sectionId) ?? []), item]);
  }
  return {
    semester,
    sections,
    sectionById: new Map(sections.map((section) => [section._id.toString(), section])),
    classesBySection,
    hasTimes: classes !== null,
  };
}
export type Offer = NonNullable<Awaited<ReturnType<typeof loadOffer>>>;

/** Adds what the rules need to know about one student. */
export async function loadRuleContext(
  student: Types.ObjectId,
  offer: Offer,
  session: ClientSession | null = null,
): Promise<RuleContext> {
  const { semester, sectionById, classesBySection } = offer;
  const enrollments = await EnrollmentModel.find({ student, status: 'enrolled' })
    .populate('section', 'resultStatus')
    .session(session)
    .lean<
      {
        course: Types.ObjectId;
        semester: Types.ObjectId;
        gradePoint: number | null;
        section: { _id: Types.ObjectId; resultStatus: string };
      }[]
    >();
  // Read inside the transaction, so an exam that was set a moment ago counts.
  const exams = await ExamModel.find({ semester: semester._id }).session(session).lean();
  return {
    window: windowState(semester.registrationOpensAt, semester.registrationClosesAt),
    week: {
      workingDays: semester.workingDays,
      periods: semester.periods.map(({ start, end }) => ({ start, end })),
    },
    maxCredits: semester.maxCredits,
    sectionById,
    classesBySection,
    examsBySection: new Map(exams.map((exam) => [exam.section.toString(), exam])),
    registered: enrollments
      .filter((item) => item.semester.equals(semester._id))
      .map((item) => item.section._id.toString()),
    passed: new Set(
      enrollments
        .filter((item) => item.section.resultStatus === 'published' && (item.gradePoint ?? 0) > 0)
        .map((item) => item.course.toString()),
    ),
  };
}

export async function requireStudent(user: Types.ObjectId) {
  const student = await StudentModel.findOne({ user }).lean();
  if (!student) throw notFound('Student record');
  return student;
}

export async function getRegistration(user: Types.ObjectId): Promise<RegistrationDto> {
  const student = await requireStudent(user);
  const offer = await loadOffer();
  if (!offer) {
    return {
      semester: null,
      window: { state: 'unset', opensAt: null, closesAt: null },
      hasTimes: false,
      week: { workingDays: [], periods: [] },
      credits: { used: 0, max: 0 },
      courses: [],
    };
  }
  const { semester, sections, classesBySection, hasTimes } = offer;
  const context = await loadRuleContext(student._id, offer);

  const courses = new Map<string, RegistrationCourse>();
  for (const section of sections) {
    const { course, cohort } = section;
    const id = section._id.toString();
    const courseId = course._id.toString();
    if (!courses.has(courseId)) {
      courses.set(courseId, {
        id: courseId,
        label: course.code,
        title: course.title,
        credits: course.credits,
        isRetake: context.passed.has(courseId),
        prerequisites: course.prerequisites.map((item) => ({
          label: item.code,
          isPassed: context.passed.has(item._id.toString()),
        })),
        sections: [],
      });
    }
    const isRegistered = context.registered.includes(id);
    courses.get(courseId)!.sections.push({
      id,
      label: section.label,
      teacher: section.teacher.name,
      cohort: cohort?.label ?? null,
      isOwnCohort: Boolean(cohort?._id.equals(student.cohort)),
      capacity: section.capacity,
      seatsLeft: Math.max(0, section.capacity - section.enrolledCount),
      slots: (classesBySection.get(id) ?? []).map(({ day, startPeriod, length, room, kind }) => ({
        day,
        startPeriod,
        length,
        room,
        kind,
      })),
      isRegistered,
      block: isRegistered ? null : findBlock(section, context),
    });
  }

  const sorted = [...courses.values()].sort((a, b) => a.label.localeCompare(b.label));
  for (const course of sorted) {
    // The section of the own cohort comes first, because it is the usual choice.
    course.sections.sort((a, b) => Number(b.isOwnCohort) - Number(a.isOwnCohort) || a.label.localeCompare(b.label));
  }
  return {
    semester: semester.name,
    window: {
      state: context.window,
      opensAt: semester.registrationOpensAt?.toISOString() ?? null,
      closesAt: semester.registrationClosesAt?.toISOString() ?? null,
    },
    hasTimes,
    week: context.week,
    credits: { used: usedCredits(context), max: context.maxCredits },
    courses: sorted,
  };
}
