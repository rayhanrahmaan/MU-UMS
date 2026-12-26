import { StudentModel } from '../modules/users/student.model';
import { UserModel } from '../modules/users/user.model';
import { TranscriptModel } from '../modules/transcripts/transcript.model';
import { issueTranscript } from '../modules/transcripts/transcripts.service';
import * as data from './data';

/** Issues one transcript in the name of the registrar. Skipped when the student has any transcript already. */
export async function seedTranscript() {
  const [student, registrar] = await Promise.all([
    StudentModel.findOne({ studentId: data.transcriptStudent }, '_id').lean(),
    UserModel.findOne({ loginId: 'registrar' }, '_id').lean(),
  ]);
  if (!student || !registrar || (await TranscriptModel.exists({ student: student._id }))) return;
  await issueTranscript(registrar._id, { student: student._id.toString(), acceptAddress: true });
}
