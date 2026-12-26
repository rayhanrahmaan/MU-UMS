import type { ClientSession, Types } from 'mongoose';
import {
  calculateCgpa,
  calculateGpa,
  type CourseAttempt,
  type MarkPart,
  type ResultStatus,
  type SemesterResultDto,
} from '@ums/shared';
import { EnrollmentModel, type Enrollment } from '../registration/enrollment.model';

export interface PublishedEnrollment extends Omit<Enrollment, 'section' | 'course' | 'semester'> {
  section: { _id: Types.ObjectId; resultStatus: ResultStatus; markDistribution: MarkPart[] };
  course: { _id: Types.ObjectId; code: string; title: string };
  semester: { _id: Types.ObjectId; name: string; startDate: Date };
}

/**
 * Every published result of a student, oldest first. All student pages, the planner and the
 * transcript read results through this function, so an unpublished mark has no other way out.
 */
export async function findPublishedResults(
  student: Types.ObjectId,
  session: ClientSession | null = null,
): Promise<PublishedEnrollment[]> {
  const enrollments = await EnrollmentModel.find({ student, status: 'enrolled', gradePoint: { $ne: null } })
    .populate('section', 'resultStatus markDistribution')
    .populate('course', 'code title')
    .populate('semester', 'name startDate')
    .session(session)
    .lean<PublishedEnrollment[]>();
  return enrollments
    .filter((item) => item.section.resultStatus === 'published')
    .sort(
      (a, b) =>
        a.semester.startDate.getTime() - b.semester.startDate.getTime() || a.course.code.localeCompare(b.course.code),
    );
}

export const toAttempt = ({ course, credits, gradePoint }: PublishedEnrollment): CourseAttempt => ({
  courseId: course._id.toString(),
  credits,
  gradePoint: gradePoint!,
});

/** Groups published results by semester, oldest first, with the CGPA at the end of each one. */
export function toSemesterResults(results: PublishedEnrollment[]): SemesterResultDto[] {
  const bySemester = new Map<string, PublishedEnrollment[]>();
  for (const item of results) {
    bySemester.set(item.semester.name, [...(bySemester.get(item.semester.name) ?? []), item]);
  }
  const attempts: CourseAttempt[] = [];
  return [...bySemester].map(([semester, items]) => {
    const graded = items.map(toAttempt);
    attempts.push(...graded);
    return {
      semester,
      gpa: calculateGpa(graded),
      cgpa: calculateCgpa(attempts),
      credits: graded.reduce((sum, item) => sum + item.credits, 0),
      courses: items.map((item) => ({
        code: item.course.code,
        title: item.course.title,
        credits: item.credits,
        marks: item.section.markDistribution.map(({ name, max }) => ({
          name,
          max,
          score: item.marks.find((mark) => mark.name === name)?.score ?? 0,
        })),
        total: item.total!,
        grade: item.grade!,
        gradePoint: item.gradePoint!,
      })),
    };
  });
}
