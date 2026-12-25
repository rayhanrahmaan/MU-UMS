import type { ClientSession, Types } from 'mongoose';
import { windowState } from '@ums/shared';
import { inTransaction } from '../../config/db';
import { AppError, conflict, notFound } from '../../utils/errors';
import { SectionModel } from '../sections/section.model';
import { StudentModel } from '../users/student.model';
import { EnrollmentModel } from './enrollment.model';
import { findBlock, findWindowBlock } from './registration.rules';
import { loadOffer, loadRuleContext, requireStudent, type Offer } from './registration.service';

async function requireOffer(): Promise<Offer> {
  const offer = await loadOffer();
  if (!offer) throw conflict('No semester is active');
  return offer;
}

/**
 * Makes parallel requests of one student wait for each other. Both write to the same record,
 * so MongoDB lets one finish and starts the other again. The second one then sees the new
 * credits and cannot pass the limit.
 */
async function lockStudent(student: Types.ObjectId, session: ClientSession) {
  await StudentModel.updateOne({ _id: student }, { $inc: { registrationRevision: 1 } }, { session });
}

export async function register(user: Types.ObjectId, sectionId: string): Promise<void> {
  const student = await requireStudent(user);
  const offer = await requireOffer();
  const section = offer.sectionById.get(sectionId);
  if (!section) throw notFound('This section');

  await inTransaction(async (session) => {
    await lockStudent(student._id, session);
    // Read after the lock, so it includes a registration that finished a moment ago.
    const context = await loadRuleContext(student._id, offer, session);
    if (context.registered.includes(sectionId)) throw conflict('You are already registered in this section');
    const block = findBlock(section, context);
    if (block) throw new AppError(409, block.code, block.message);

    // The count goes up only while a seat is free. The last seat can never be given twice.
    const seat = await SectionModel.updateOne(
      { _id: sectionId, isArchived: false, $expr: { $lt: ['$enrolledCount', '$capacity'] } },
      { $inc: { enrolledCount: 1 } },
      { session },
    );
    if (seat.modifiedCount === 0) {
      throw new AppError(409, 'SECTION_FULL', 'The last seat in this section was just taken');
    }

    const { course } = section;
    await EnrollmentModel.updateOne(
      { student: student._id, course: course._id, semester: offer.semester._id },
      {
        $set: { section: sectionId, credits: course.credits, status: 'enrolled' },
        $setOnInsert: { marks: [], total: null, grade: null, gradePoint: null },
      },
      { session, upsert: true },
    );
  });
}

export async function drop(user: Types.ObjectId, sectionId: string): Promise<void> {
  const student = await requireStudent(user);
  const { semester } = await requireOffer();
  const block = findWindowBlock(windowState(semester.registrationOpensAt, semester.registrationClosesAt));
  if (block) throw new AppError(409, block.code, `${block.message}. Ask the administrator to change your courses`);

  await inTransaction(async (session) => {
    await lockStudent(student._id, session);
    const dropped = await EnrollmentModel.updateOne(
      { student: student._id, section: sectionId, semester: semester._id, status: 'enrolled' },
      { $set: { status: 'dropped' } },
      { session },
    );
    // Only the request that really dropped the course gives the seat back.
    if (dropped.modifiedCount === 0) throw notFound('This registration');
    await SectionModel.updateOne(
      { _id: sectionId, enrolledCount: { $gt: 0 } },
      { $inc: { enrolledCount: -1 } },
      { session },
    );
  });
}
