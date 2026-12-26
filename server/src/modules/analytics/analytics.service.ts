import type { Types } from 'mongoose';
import { attendancePercent, GRADE_SCALE, passRate, type AnalyticsDto, type CourseSeats } from '@ums/shared';
import { notFound } from '../../utils/errors';
import { CourseModel, SemesterModel } from '../academics/academics.models';
import { addCounts, loadSessions, toWeeks } from '../attendance/report.service';
import { EnrollmentModel } from '../registration/enrollment.model';
import { SectionModel, type Section } from '../sections/section.model';

/** A semester has fewer weeks than this. */
const ALL_WEEKS = 40;

interface AnalyticsQuery {
  semester?: string;
  department?: string;
}

type SectionWithCourse = Omit<Section, 'course'> & { course: { _id: Types.ObjectId; code: string; title: string } };

/** Uses published results only, so nobody can read an open result from the numbers. */
export async function getAnalytics({ semester: id, department }: AnalyticsQuery): Promise<AnalyticsDto> {
  const semester = await SemesterModel.findOne(id ? { _id: id } : { isActive: true }, 'name').lean();
  if (id && !semester) throw notFound('Semester');
  const courseFilter = department ? { course: { $in: await CourseModel.distinct('_id', { department }) } } : {};
  const sections = semester
    ? await SectionModel.find({ semester: semester._id, isArchived: false, ...courseFilter })
        .populate('course', 'code title')
        .lean<SectionWithCourse[]>()
    : [];

  const published = sections.filter((section) => section.resultStatus === 'published');
  const [enrollments, sessions] = await Promise.all([
    EnrollmentModel.find(
      { section: { $in: published.map((section) => section._id) }, status: 'enrolled', grade: { $ne: null } },
      'section grade gradePoint',
    ).lean(),
    loadSessions(sections.map((section) => section._id)),
  ]);

  const courseOf = new Map(sections.map((section) => [section._id.toString(), section.course]));
  const passByCourse = new Map<string, { code: string; title: string; graded: number; passed: number }>();
  const results = { graded: 0, passed: 0 };
  for (const { section, gradePoint } of enrollments) {
    const { code, title } = courseOf.get(section.toString())!;
    const item = passByCourse.get(code) ?? { code, title, graded: 0, passed: 0 };
    const passed = (gradePoint ?? 0) > 0 ? 1 : 0;
    item.graded += 1;
    item.passed += passed;
    results.graded += 1;
    results.passed += passed;
    passByCourse.set(code, item);
  }

  const seatsByCourse = new Map<string, CourseSeats>();
  for (const { course, enrolledCount, capacity } of sections) {
    const item = seatsByCourse.get(course.code) ?? { code: course.code, title: course.title, taken: 0, seats: 0 };
    item.taken += enrolledCount;
    item.seats += capacity;
    seatsByCourse.set(course.code, item);
  }

  return {
    semester: semester && { id: semester._id.toString(), label: semester.name },
    sectionCount: sections.length,
    publishedCount: published.length,
    results,
    grades: GRADE_SCALE.map(({ grade }) => ({ grade, count: enrollments.filter((item) => item.grade === grade).length })),
    courses: [...passByCourse.values()].sort(
      (a, b) => passRate(a)! - passRate(b)! || a.code.localeCompare(b.code),
    ),
    attendance: {
      percent: attendancePercent(addCounts(sessions.map((session) => session.counts))),
      weeks: toWeeks(sessions, ALL_WEEKS),
    },
    seats: [...seatsByCourse.values()].sort(
      (a, b) => b.taken / b.seats - a.taken / a.seats || a.code.localeCompare(b.code),
    ),
  };
}
