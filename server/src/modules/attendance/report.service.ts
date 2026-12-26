import type { Types } from 'mongoose';
import {
  attendancePercent,
  emptyCounts,
  weekStart,
  type AttendanceCounts,
  type AttendanceOverviewDto,
  type AttendanceStatus,
  type AttendanceWeek,
  type CourseAttendance,
  type SectionAttendance,
  type SectionReportDto,
} from '@ums/shared';
import type { CurrentUser } from '../../middleware/auth';
import { SemesterModel, type Semester } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import { requireStudent } from '../registration/registration.service';
import {
  findActiveSections,
  requireSection,
  sectionNameRefs,
  toSectionName,
  type NamedSection,
} from '../sections/access';
import type { StudentRef } from './attendance.service';
import { countBySession } from './counts';
import { AttendanceRecordModel } from './record.model';
import { AttendanceSessionModel } from './session.model';

const CHART_WEEKS = 8;

interface CountedSession {
  _id: Types.ObjectId;
  section: Types.ObjectId;
  date: string;
  counts: AttendanceCounts;
}

export function addCounts(items: AttendanceCounts[]): AttendanceCounts {
  const sum = emptyCounts();
  for (const item of items) {
    sum.present += item.present;
    sum.late += item.late;
    sum.absent += item.absent;
    sum.excused += item.excused;
  }
  return sum;
}

/** Closed classes only. An open class would look like many absent students. */
export async function loadSessions(sections: Types.ObjectId[]): Promise<CountedSession[]> {
  const sessions = await AttendanceSessionModel.find(
    { section: { $in: sections }, status: 'closed' },
    'section date',
  )
    .sort({ date: 1, startPeriod: 1 })
    .lean();
  const counts = await countBySession(sessions.map((item) => item._id));
  return sessions.map(({ _id, section, date }) => ({ _id, section, date, counts: counts.get(_id.toString())! }));
}

export function toWeeks(sessions: CountedSession[], limit = CHART_WEEKS): AttendanceWeek[] {
  const byWeek = new Map<string, AttendanceCounts[]>();
  for (const { date, counts } of sessions) {
    const start = weekStart(date);
    byWeek.set(start, [...(byWeek.get(start) ?? []), counts]);
  }
  return [...byWeek]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([start, items]) => {
      const percent = attendancePercent(addCounts(items));
      return percent === null ? [] : [{ start, percent }];
    })
    .slice(-limit);
}

function toSectionAttendance(section: NamedSection, sessions: CountedSession[]): SectionAttendance {
  const own = sessions.filter((item) => item.section.equals(section._id));
  const last = own.at(-1);
  return {
    section: toSectionName(section),
    studentCount: section.enrolledCount,
    classCount: own.length,
    percent: attendancePercent(addCounts(own.map((item) => item.counts))),
    lastPercent: last ? attendancePercent(last.counts) : null,
  };
}

export async function getOverview(user: CurrentUser): Promise<AttendanceOverviewDto> {
  const sections = await findActiveSections(user);
  const sessions = await loadSessions(sections.map((item) => item._id));
  return { weeks: toWeeks(sessions), sections: sections.map((section) => toSectionAttendance(section, sessions)) };
}

export async function getSectionReport(user: CurrentUser, id: string): Promise<SectionReportDto> {
  const section = await requireSection(user, id);
  const sessions = await loadSessions([section._id]);
  const [enrollments, rows] = await Promise.all([
    EnrollmentModel.find({ section: section._id, status: 'enrolled' }, 'student')
      .populate('student', 'studentId name')
      .lean<{ student: StudentRef }[]>(),
    AttendanceRecordModel.aggregate<{
      _id: { student: Types.ObjectId; status: AttendanceStatus };
      count: number;
    }>([
      { $match: { session: { $in: sessions.map((item) => item._id) } } },
      { $group: { _id: { student: '$student', status: '$status' }, count: { $sum: 1 } } },
    ]),
  ]);
  const countsOf = new Map(enrollments.map(({ student }) => [student._id.toString(), emptyCounts()]));
  for (const { _id, count } of rows) {
    // Students who dropped the course have records too, but they are not in the list.
    const counts = countsOf.get(_id.student.toString());
    if (counts) counts[_id.status] = count;
  }
  return {
    ...toSectionAttendance(section, sessions),
    weeks: toWeeks(sessions),
    students: enrollments
      .map(({ student }) => {
        const counts = countsOf.get(student._id.toString())!;
        return {
          student: student._id.toString(),
          studentId: student.studentId,
          name: student.name,
          counts,
          percent: attendancePercent(counts),
        };
      })
      .sort((a, b) => a.studentId.localeCompare(b.studentId)),
  };
}

/** Attendance of the signed-in student in the registered courses of the active semester. */
export async function getOwnAttendance(user: Types.ObjectId): Promise<CourseAttendance[]> {
  const [student, semester] = await Promise.all([
    requireStudent(user),
    SemesterModel.findOne({ isActive: true }).lean<Semester>(),
  ]);
  if (!semester) return [];
  const enrollments = await EnrollmentModel.find(
    { student: student._id, semester: semester._id, status: 'enrolled' },
    'section',
  )
    .populate({ path: 'section', populate: [...sectionNameRefs, { path: 'teacher', select: 'name' }] })
    .lean<{ section: Omit<NamedSection, 'teacher'> & { teacher: { _id: Types.ObjectId; name: string } } }[]>();
  const sections = enrollments.map((item) => item.section);
  const sessions = await AttendanceSessionModel.find({ section: { $in: sections.map((item) => item._id) } })
    .sort({ date: -1, startPeriod: -1 })
    .lean();
  const records = await AttendanceRecordModel.find({
    student: student._id,
    session: { $in: sessions.map((item) => item._id) },
  }).lean();
  const statusOf = new Map(records.map((record) => [record.session.toString(), record.status]));

  return sections
    .map((section) => {
      const counts = emptyCounts();
      const classes = sessions.flatMap((session) => {
        const status = statusOf.get(session._id.toString());
        // No record means that the class is still open, or was before the student registered.
        if (!status || !session.section.equals(section._id)) return [];
        counts[status] += 1;
        const period = semester.periods[session.startPeriod];
        return [
          {
            id: session._id.toString(),
            date: session.date,
            startPeriod: session.startPeriod,
            start: period?.start ?? '',
            end: period?.end ?? '',
            isExtra: session.isExtra,
            status,
          },
        ];
      });
      return {
        section: toSectionName({ ...section, teacher: section.teacher._id }),
        teacher: section.teacher.name,
        counts,
        percent: attendancePercent(counts),
        classes,
      };
    })
    .sort((a, b) => a.section.name.localeCompare(b.section.name));
}
