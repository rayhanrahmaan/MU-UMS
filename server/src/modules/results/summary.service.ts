import type { Types } from 'mongoose';
import { calculateCgpa, earnedCredits, type AcademicSummaryDto } from '@ums/shared';
import { notFound } from '../../utils/errors';
import { StudentModel } from '../users/student.model';
import { findPublishedResults, toAttempt, toSemesterResults } from './published.service';

/** Marks that are not published never count and never leave the server. */
export async function getAcademicSummary(user: Types.ObjectId): Promise<AcademicSummaryDto> {
  const student = await StudentModel.findOne({ user }, 'program cohort')
    .populate('program', 'totalCredits')
    .populate('cohort', 'batch')
    .lean<{ _id: Types.ObjectId; program: { totalCredits: number }; cohort: { batch: number } }>();
  if (!student) throw notFound('Student record');

  const published = await findPublishedResults(student._id);
  const attempts = published.map(toAttempt);
  return {
    batch: student.cohort.batch,
    cgpa: calculateCgpa(attempts),
    completedCredits: earnedCredits(attempts),
    totalCredits: student.program.totalCredits,
    semesters: toSemesterResults(published).map(({ semester, cgpa }) => ({ name: semester, cgpa: cgpa! })),
  };
}
