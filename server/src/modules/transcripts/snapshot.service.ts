import type { ClientSession, Types } from 'mongoose';
import { calculateCgpa, earnedCredits, type TranscriptSnapshot } from '@ums/shared';
import { notFound } from '../../utils/errors';
import { findPublishedResults, toAttempt, toSemesterResults } from '../results/published.service';
import { StudentModel } from '../users/student.model';
import type { Transcript } from './transcript.model';

export interface SnapshotResult {
  student: { _id: Types.ObjectId; studentId: string; name: string };
  /** Null while the student has no published results. */
  snapshot: TranscriptSnapshot | null;
  grades: Transcript['grades'];
}

/** Collects the published results of a student as they are now. */
export async function createSnapshot(id: string, session: ClientSession | null = null): Promise<SnapshotResult> {
  const student = await StudentModel.findById(id, 'studentId name program cohort')
    .populate('program', 'name totalCredits')
    .populate('cohort', 'label batch')
    .session(session)
    .lean<
      SnapshotResult['student'] & {
        program: { name: string; totalCredits: number };
        cohort: { label: string; batch: number };
      }
    >();
  if (!student) throw notFound('Student');

  const results = await findPublishedResults(student._id, session);
  const attempts = results.map(toAttempt);
  const cgpa = calculateCgpa(attempts);
  return {
    student: { _id: student._id, studentId: student.studentId, name: student.name },
    grades: results.map((item) => ({ section: item.section._id, grade: item.grade! })),
    snapshot: cgpa === null ? null : {
      student: {
        name: student.name,
        studentId: student.studentId,
        program: student.program.name,
        batch: student.cohort.batch,
        cohort: student.cohort.label,
      },
      semesters: toSemesterResults(results).map((item) => ({
        name: item.semester,
        credits: item.credits,
        gpa: item.gpa!,
        cgpa: item.cgpa!,
        // Marks stay private. A transcript shows only grades.
        courses: item.courses.map(({ code, title, credits, grade, gradePoint }) => ({
          code,
          title,
          credits,
          grade,
          gradePoint,
        })),
      })),
      cgpa,
      completedCredits: earnedCredits(attempts),
      totalCredits: student.program.totalCredits,
    },
  };
}
