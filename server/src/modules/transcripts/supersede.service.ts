import type { ClientSession, Types } from 'mongoose';
import { logChanges } from '../audit/audit.service';
import { EnrollmentModel } from '../registration/enrollment.model';
import { TranscriptModel } from './transcript.model';

/**
 * Runs when the results of a section are published. A valid transcript that shows another grade
 * for this section becomes superseded. One with the same grade stays valid.
 */
export async function supersedeChanged(section: Types.ObjectId, actor: Types.ObjectId, session: ClientSession) {
  const transcripts = await TranscriptModel.find(
    { 'grades.section': section, status: 'valid' },
    'student serial grades',
  )
    .session(session)
    .lean();
  if (transcripts.length === 0) return;

  const enrollments = await EnrollmentModel.find(
    { section, status: 'enrolled', student: { $in: transcripts.map((item) => item.student) } },
    'student grade',
  )
    .session(session)
    .lean();
  const gradeOf = new Map(enrollments.map((item) => [item.student.toString(), item.grade]));
  const changed = transcripts.filter(
    (item) =>
      gradeOf.get(item.student.toString()) !== item.grades.find((entry) => entry.section.equals(section))!.grade,
  );
  if (changed.length === 0) return;

  await TranscriptModel.updateMany(
    { _id: { $in: changed.map((item) => item._id) } },
    { status: 'superseded', endedAt: new Date() },
    { session },
  );
  await logChanges(
    changed.map((item) => ({
      actor,
      action: 'transcript.supersede' as const,
      section,
      student: item.student,
      part: null,
      subject: item.serial,
      before: 'valid',
      after: 'superseded',
    })),
    session,
  );
}
