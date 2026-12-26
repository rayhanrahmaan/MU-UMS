import type { Types } from 'mongoose';
import type { SemesterResultDto } from '@ums/shared';
import { requireStudent } from '../registration/registration.service';
import { findPublishedResults, toSemesterResults } from './published.service';

/** Published results of the signed-in student, newest semester first. Other results are left out completely. */
export async function getOwnResults(user: Types.ObjectId): Promise<SemesterResultDto[]> {
  const student = await requireStudent(user);
  return toSemesterResults(await findPublishedResults(student._id)).reverse();
}
