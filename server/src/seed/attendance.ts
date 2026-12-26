import { randomBytes } from 'node:crypto';
import type { Types } from 'mongoose';
import { addDays, CAMPUS_OFFSET_MS, campusNow, toMinutes, university, type AttendanceStatus } from '@ums/shared';
import { inTransaction } from '../config/db';
import { AttendanceRecordModel } from '../modules/attendance/record.model';
import { AttendanceSessionModel } from '../modules/attendance/session.model';
import { EnrollmentModel } from '../modules/registration/enrollment.model';
import * as data from './data';

const MINUTE_MS = 60_000;

/** The last dates before today that fall on one of the class days, oldest first. */
function pastDates(days: number[], count: number): string[] {
  const dates: string[] = [];
  for (let date = addDays(campusNow().date, -1); dates.length < count; date = addDays(date, -1)) {
    if (days.includes(new Date(date).getUTCDay())) dates.unshift(date);
  }
  return dates;
}

/** The same pattern on every run: most students come, a few come late and some miss many classes. */
function demoStatus(student: number, session: number): AttendanceStatus {
  if (data.oftenAbsent.includes(student)) return session % 5 < 2 ? 'absent' : 'present';
  const value = (student * 13 + session * 7 + student * session) % 23;
  if (value < 2) return 'absent';
  if (value < 4) return 'late';
  return value === 4 && session % 4 === 0 ? 'excused' : 'present';
}

/** Adds past classes with attendance. Skipped for a section that has any attendance already. */
export async function seedAttendance(sectionIds: Map<string, Types.ObjectId>) {
  for (const name of data.attendanceSections) {
    const section = sectionIds.get(name);
    const plan = data.activeSections.find((item) => `${item.course} ${item.label}` === name);
    if (!section || !plan) throw new Error(`The seed data refers to "${name}", which does not exist`);
    if (await AttendanceSessionModel.exists({ section })) continue;

    const enrollments = await EnrollmentModel.find({ section, status: 'enrolled' }, 'student')
      .populate('student', 'studentId')
      .lean<{ student: { _id: Types.ObjectId; studentId: string } }[]>();
    const students = enrollments
      .map((item) => item.student)
      .sort((a, b) => a.studentId.localeCompare(b.studentId))
      .map((item) => item._id);

    const sessions = pastDates(plan.slots.map(([day]) => day), data.attendanceClasses).map((date) => {
      const startPeriod = plan.slots.find(([day]) => day === new Date(date).getUTCDay())![1];
      const { start, end } = university.periods[startPeriod]!;
      const at = (time: string) => new Date(Date.parse(date) - CAMPUS_OFFSET_MS + toMinutes(time) * MINUTE_MS);
      return {
        section,
        date,
        startPeriod,
        status: 'closed' as const,
        secret: randomBytes(32).toString('base64url'),
        // The semester has not started on these dates, so the classes are not in the routine.
        isExtra: date < data.semesters.at(-1)!.startDate,
        openedAt: at(start),
        autoCloseAt: at(end),
        closedAt: at(end),
      };
    });

    await inTransaction(async (session) => {
      const docs = await AttendanceSessionModel.insertMany(sessions, { session });
      await AttendanceRecordModel.insertMany(
        docs.flatMap((doc, sessionIndex) =>
          students.map((student, studentIndex) => {
            const status = demoStatus(studentIndex, sessionIndex);
            const minutes = status === 'late' ? 14 : 1 + (studentIndex % 7);
            return {
              session: doc._id,
              student,
              status,
              method: status === 'absent' ? ('auto' as const) : ('manual' as const),
              markedAt: status === 'absent' ? doc.autoCloseAt : new Date(doc.openedAt.getTime() + minutes * MINUTE_MS),
            };
          }),
        ),
        { session },
      );
    });
  }
}
