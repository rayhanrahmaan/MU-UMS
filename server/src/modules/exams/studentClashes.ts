import type { ClientSession, Types } from 'mongoose';
import { examsOverlap, type ExamTime } from '@ums/shared';
import { EnrollmentModel } from '../registration/enrollment.model';

/** Registered students of a section who are also registered in one of the other sections. */
export async function countSharedStudents(
  section: Types.ObjectId,
  others: Types.ObjectId[],
  session: ClientSession | null = null,
): Promise<number> {
  if (others.length === 0) return 0;
  const students = await EnrollmentModel.find({ section, status: 'enrolled' }, 'student').session(session).lean();
  const shared = await EnrollmentModel.find(
    { section: { $in: others }, status: 'enrolled', student: { $in: students.map((item) => item.student) } },
    'student',
  )
    .session(session)
    .lean();
  return new Set(shared.map((item) => item.student.toString())).size;
}

/** For each section, the number of students who have another exam at the same time. */
export async function countStudentClashes(exams: (ExamTime & { section: Types.ObjectId })[]): Promise<Map<string, number>> {
  const examOf = new Map(exams.map((exam) => [exam.section.toString(), exam]));
  const enrollments = await EnrollmentModel.find(
    { section: { $in: exams.map((exam) => exam.section) }, status: 'enrolled' },
    'student section',
  ).lean();
  const sectionsOf = new Map<string, string[]>();
  for (const { student, section } of enrollments) {
    const key = student.toString();
    sectionsOf.set(key, [...(sectionsOf.get(key) ?? []), section.toString()]);
  }
  const counts = new Map<string, number>();
  for (const sections of sectionsOf.values()) {
    for (const id of sections) {
      const hasClash = sections.some((other) => other !== id && examsOverlap(examOf.get(id)!, examOf.get(other)!));
      if (hasClash) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}
