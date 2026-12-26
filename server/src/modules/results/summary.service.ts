import type { Types } from 'mongoose';
import { calculateCgpa, earnedCredits, type AcademicSummaryDto, type CourseAttempt } from '@ums/shared';
import { notFound } from '../../utils/errors';
import { EnrollmentModel } from '../registration/enrollment.model';
import { StudentModel } from '../users/student.model';

interface GradedEnrollment {
  course: Types.ObjectId;
  credits: number;
  gradePoint: number;
  section: { resultStatus: string };
  semester: { name: string; startDate: Date };
}

/** Marks that are not published never count and never leave the server. */
export async function getAcademicSummary(user: Types.ObjectId): Promise<AcademicSummaryDto> {
  const student = await StudentModel.findOne({ user }, 'program cohort')
    .populate('program', 'totalCredits')
    .populate('cohort', 'batch')
    .lean<{ _id: Types.ObjectId; program: { totalCredits: number }; cohort: { batch: number } }>();
  if (!student) throw notFound('Student record');

  const enrollments = await EnrollmentModel.find(
    { student: student._id, status: 'enrolled', gradePoint: { $ne: null } },
    'course credits gradePoint section semester',
  )
    .populate('section', 'resultStatus')
    .populate('semester', 'name startDate')
    .lean<GradedEnrollment[]>();
  const published = enrollments
    .filter((item) => item.section.resultStatus === 'published')
    .sort((a, b) => a.semester.startDate.getTime() - b.semester.startDate.getTime());

  // The attempts grow semester by semester, so each point holds everything up to its end.
  const attempts: CourseAttempt[] = [];
  const cgpaBySemester = new Map<string, number>();
  for (const { course, credits, gradePoint, semester } of published) {
    attempts.push({ courseId: course.toString(), credits, gradePoint });
    cgpaBySemester.set(semester.name, calculateCgpa(attempts)!);
  }
  return {
    batch: student.cohort.batch,
    cgpa: calculateCgpa(attempts),
    completedCredits: earnedCredits(attempts),
    totalCredits: student.program.totalCredits,
    semesters: [...cgpaBySemester].map(([name, cgpa]) => ({ name, cgpa })),
  };
}
