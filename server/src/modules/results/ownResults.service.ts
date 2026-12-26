import type { Types } from 'mongoose';
import {
  calculateCgpa,
  calculateGpa,
  type CourseAttempt,
  type MarkPart,
  type ResultStatus,
  type SemesterResultDto,
} from '@ums/shared';
import { EnrollmentModel, type Enrollment } from '../registration/enrollment.model';
import { requireStudent } from '../registration/registration.service';

interface ResultRow extends Omit<Enrollment, 'section' | 'course' | 'semester'> {
  section: { resultStatus: ResultStatus; markDistribution: MarkPart[] };
  course: { _id: Types.ObjectId; code: string; title: string };
  semester: { name: string; startDate: Date };
}

/** Published results of the signed-in student, newest semester first. Other results are left out completely. */
export async function getOwnResults(user: Types.ObjectId): Promise<SemesterResultDto[]> {
  const student = await requireStudent(user);
  const enrollments = await EnrollmentModel.find({
    student: student._id,
    status: 'enrolled',
    gradePoint: { $ne: null },
  })
    .populate('section', 'resultStatus markDistribution')
    .populate('course', 'code title')
    .populate('semester', 'name startDate')
    .lean<ResultRow[]>();
  const published = enrollments
    .filter((item) => item.section.resultStatus === 'published')
    .sort(
      (a, b) =>
        a.semester.startDate.getTime() - b.semester.startDate.getTime() || a.course.code.localeCompare(b.course.code),
    );

  const bySemester = new Map<string, ResultRow[]>();
  for (const item of published) {
    bySemester.set(item.semester.name, [...(bySemester.get(item.semester.name) ?? []), item]);
  }
  const attempts: CourseAttempt[] = [];
  const semesters: SemesterResultDto[] = [];
  for (const [semester, items] of bySemester) {
    const graded = items.map((item) => ({
      courseId: item.course._id.toString(),
      credits: item.credits,
      gradePoint: item.gradePoint!,
    }));
    attempts.push(...graded);
    semesters.push({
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
    });
  }
  return semesters.reverse();
}
