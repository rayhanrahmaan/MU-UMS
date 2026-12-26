import type { Types } from 'mongoose';
import {
  AUTO_CLOSE_MINUTES,
  campusNow,
  emptyCounts,
  LATE_AFTER_MINUTES,
  type AttendanceCounts,
  type AttendanceSessionDetailDto,
  type AttendanceSessionDto,
  type AttendanceStatus,
  type RosterEntry,
} from '@ums/shared';
import { inTransaction } from '../../config/db';
import type { CurrentUser } from '../../middleware/auth';
import { conflict, invalidField, notFound } from '../../utils/errors';
import { SemesterModel, type Semester } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import { findLiveClasses } from '../routine/personal.service';
import { findActiveSections, requireSection, toSectionName, type NamedSection } from '../sections/access';
import { announceClosed, announceMarked } from './attendance.live';
import type { StartSessionInput } from './attendance.schema';
import { countBySession } from './counts';
import { createSessionSecret } from './qrToken';
import { AttendanceRecordModel, type AttendanceRecord } from './record.model';
import { AttendanceSessionModel, type AttendanceSession } from './session.model';

const MINUTE_MS = 60_000;
const RECENT_SESSIONS = 30;

export const lateFrom = (openedAt: Date) => new Date(openedAt.getTime() + LATE_AFTER_MINUTES * MINUTE_MS);

const isDuplicate = (error: unknown) => (error as { code?: unknown }).code === 11000;

function toDto(
  session: AttendanceSession,
  section: NamedSection,
  periods: Semester['periods'],
  counts: AttendanceCounts,
): AttendanceSessionDto {
  const period = periods[session.startPeriod];
  return {
    id: session._id.toString(),
    section: toSectionName(section),
    date: session.date,
    startPeriod: session.startPeriod,
    start: period?.start ?? '',
    end: period?.end ?? '',
    status: session.status,
    isExtra: session.isExtra,
    openedAt: session.openedAt.toISOString(),
    lateFrom: lateFrom(session.openedAt).toISOString(),
    autoCloseAt: session.autoCloseAt.toISOString(),
    counts,
    studentCount: section.enrolledCount,
  };
}

async function requireSemester(id: Types.ObjectId): Promise<Semester> {
  const semester = await SemesterModel.findById(id).lean<Semester>();
  if (!semester) throw notFound('Semester');
  return semester;
}

/** Loads a session and checks that it belongs to a section of this teacher. */
export async function requireOwnSession(user: CurrentUser, id: string) {
  const session = await AttendanceSessionModel.findById(id).lean<AttendanceSession>();
  if (!session) throw notFound('This class');
  return { session, section: await requireSection(user, session.section) };
}

export interface StudentRef {
  _id: Types.ObjectId;
  studentId: string;
  name: string;
}

export const toEntry = (student: StudentRef, record?: AttendanceRecord): RosterEntry => ({
  student: student._id.toString(),
  studentId: student.studentId,
  name: student.name,
  status: record?.status ?? null,
  method: record?.method ?? null,
  markedAt: record?.markedAt.toISOString() ?? null,
});

export async function getSession(user: CurrentUser, id: string): Promise<AttendanceSessionDetailDto> {
  const { session, section } = await requireOwnSession(user, id);
  const [semester, enrollments, records] = await Promise.all([
    requireSemester(section.semester),
    EnrollmentModel.find({ section: section._id, status: 'enrolled' }, 'student')
      .populate('student', 'studentId name')
      .lean<{ student: StudentRef }[]>(),
    AttendanceRecordModel.find({ session: session._id }).lean<AttendanceRecord[]>(),
  ]);
  const recordOf = new Map(records.map((record) => [record.student.toString(), record]));
  const roster = enrollments
    .map(({ student }) => toEntry(student, recordOf.get(student._id.toString())))
    .sort((a, b) => a.studentId.localeCompare(b.studentId));
  const counts = emptyCounts();
  for (const { status } of roster) if (status) counts[status] += 1;
  return { ...toDto(session, section, semester.periods, counts), studentCount: roster.length, roster };
}

/** The newest classes of the own sections in the active semester. */
export async function listSessions(user: CurrentUser): Promise<AttendanceSessionDto[]> {
  const sections = await findActiveSections(user);
  if (sections.length === 0) return [];
  const [semester, sessions] = await Promise.all([
    requireSemester(sections[0]!.semester),
    AttendanceSessionModel.find({ section: { $in: sections.map((item) => item._id) } })
      .sort({ date: -1, startPeriod: -1 })
      .limit(RECENT_SESSIONS)
      .lean<AttendanceSession[]>(),
  ]);
  const counts = await countBySession(sessions.map((item) => item._id));
  const sectionOf = new Map(sections.map((item) => [item._id.toString(), item]));
  return sessions.map((session) =>
    toDto(
      session,
      sectionOf.get(session.section.toString())!,
      semester.periods,
      counts.get(session._id.toString())!,
    ),
  );
}

/** Opens attendance for today. A class that is open already is returned, so a second click does no harm. */
export async function startSession(
  user: CurrentUser,
  { section: sectionId, startPeriod }: StartSessionInput,
): Promise<AttendanceSessionDetailDto> {
  const section = await requireSection(user, sectionId);
  const semester = await requireSemester(section.semester);
  if (!semester.isActive || section.isArchived) throw conflict('This section is not in the active semester');
  if (section.enrolledCount === 0) throw conflict('No students are registered in this section');
  if (startPeriod >= semester.periods.length) throw invalidField('startPeriod', 'Choose a period of the day');

  const now = new Date();
  const today = campusNow(now.getTime());
  const isInSemester =
    today.date >= semester.startDate.toISOString().slice(0, 10) &&
    today.date <= semester.endDate.toISOString().slice(0, 10);
  const planned = isInSemester
    ? await findLiveClasses(semester._id, { section: section._id, day: today.day, startPeriod })
    : null;

  let id: Types.ObjectId;
  try {
    const session = await AttendanceSessionModel.create({
      section: section._id,
      date: today.date,
      startPeriod,
      secret: createSessionSecret(),
      isExtra: !planned?.length,
      openedAt: now,
      autoCloseAt: new Date(now.getTime() + AUTO_CLOSE_MINUTES * MINUTE_MS),
    });
    id = session._id;
  } catch (error) {
    if (!isDuplicate(error)) throw error;
    const open = await AttendanceSessionModel.findOne({ section: section._id, status: 'open' }, '_id').lean();
    if (!open) {
      throw conflict('Attendance for this period is already closed. Choose another period, or correct it by hand');
    }
    id = open._id;
  }
  return getSession(user, id.toString());
}

/**
 * Closes a session and marks everybody without a record as absent. Both happen together.
 * Returns false when it was closed before.
 */
async function finishSession(id: Types.ObjectId): Promise<boolean> {
  const isFinished = await inTransaction(async (dbSession) => {
    const now = new Date();
    const session = await AttendanceSessionModel.findOneAndUpdate(
      { _id: id, status: 'open' },
      { status: 'closed', closedAt: now },
      { session: dbSession },
    ).lean<AttendanceSession>();
    if (!session) return false;

    const enrollments = await EnrollmentModel.find({ section: session.section, status: 'enrolled' }, 'student')
      .session(dbSession)
      .lean();
    if (enrollments.length > 0) {
      await AttendanceRecordModel.bulkWrite(
        enrollments.map(({ student }) => ({
          updateOne: {
            filter: { session: id, student },
            update: { $setOnInsert: { status: 'absent' as const, method: 'auto' as const, markedAt: now } },
            upsert: true,
          },
        })),
        { session: dbSession },
      );
    }
    return true;
  });
  if (isFinished) announceClosed(id.toString());
  return isFinished;
}

export async function closeSession(user: CurrentUser, id: string): Promise<AttendanceSessionDetailDto> {
  const { session } = await requireOwnSession(user, id);
  await finishSession(session._id);
  return getSession(user, id);
}

/** Closes every class that ran past its time. */
export async function closeOverdueSessions(): Promise<void> {
  const overdue = await AttendanceSessionModel.find(
    { status: 'open', autoCloseAt: { $lte: new Date() } },
    '_id',
  ).lean();
  for (const { _id } of overdue) await finishSession(_id);
}

/** The teacher decides. This works while the class is open and after it is closed. */
export async function setStatus(
  user: CurrentUser,
  id: string,
  studentId: string,
  status: AttendanceStatus,
): Promise<RosterEntry> {
  const { session, section } = await requireOwnSession(user, id);
  const enrollment = await EnrollmentModel.findOne(
    { section: section._id, student: studentId, status: 'enrolled' },
    'student',
  )
    .populate('student', 'studentId name')
    .lean<{ student: StudentRef }>();
  if (!enrollment) throw notFound('This student in the section');

  const record = await AttendanceRecordModel.findOneAndUpdate(
    { session: session._id, student: enrollment.student._id },
    { status, method: 'manual', markedAt: new Date() },
    { upsert: true, returnDocument: 'after', runValidators: true },
  ).lean<AttendanceRecord>();
  const entry = toEntry(enrollment.student, record!);
  announceMarked(id, entry);
  return entry;
}

/** The secret of an open class for its own teacher. Null when the class is closed. */
export async function findLiveSecret(user: CurrentUser, id: string): Promise<string | null> {
  await requireOwnSession(user, id);
  const open = await AttendanceSessionModel.findOne({ _id: id, status: 'open', autoCloseAt: { $gt: new Date() } })
    .select('+secret')
    .lean<AttendanceSession>();
  return open?.secret ?? null;
}
