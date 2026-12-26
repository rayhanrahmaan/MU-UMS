import type { Types } from 'mongoose';
import type { AuditEntryDto, DuesStudentDto, Page } from '@ums/shared';
import { inTransaction } from '../../config/db';
import { notFound } from '../../utils/errors';
import { escapeRegex } from '../../utils/validation';
import { listAuditEntries, logChanges } from '../audit/audit.service';
import { StudentModel } from '../users/student.model';
import type { ChangeDuesInput, ListDuesQuery } from './dues.schema';

export async function listDues(query: ListDuesQuery): Promise<Page<DuesStudentDto>> {
  const { search, cohort, state, page, pageSize } = query;
  const filter: Record<string, unknown> = {};
  if (cohort) filter.cohort = cohort;
  if (state) filter.duesCleared = state === 'cleared' ? true : { $ne: true };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ studentId: pattern }, { name: pattern }];
  }
  const [students, total] = await Promise.all([
    StudentModel.find(filter, 'studentId name cohort duesCleared')
      .sort({ studentId: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('cohort', 'label')
      .lean<
        { _id: Types.ObjectId; studentId: string; name: string; cohort: { label: string }; duesCleared: boolean }[]
      >(),
    StudentModel.countDocuments(filter),
  ]);
  return {
    items: students.map((student) => ({
      id: student._id.toString(),
      studentId: student.studentId,
      name: student.name,
      cohort: student.cohort.label,
      duesCleared: Boolean(student.duesCleared),
    })),
    total,
    page,
    pageSize,
  };
}

/** Changes all students or none. Returns how many had another state before, and only those are logged. */
export async function changeDues(
  actor: Types.ObjectId,
  { students, isCleared }: ChangeDuesInput,
): Promise<{ changed: number }> {
  const ids = [...new Set(students)];
  return inTransaction(async (session) => {
    if ((await StudentModel.countDocuments({ _id: { $in: ids } }).session(session)) !== ids.length) {
      throw notFound('One of the students');
    }
    const changing = await StudentModel.find({ _id: { $in: ids }, duesCleared: { $ne: isCleared } }, '_id')
      .session(session)
      .lean();
    await StudentModel.updateMany(
      { _id: { $in: changing.map((item) => item._id) } },
      { duesCleared: isCleared },
      { session },
    );
    await logChanges(
      changing.map((item) => ({
        actor,
        action: 'dues.change' as const,
        section: null,
        student: item._id,
        part: null,
        before: isCleared ? 'due' : 'cleared',
        after: isCleared ? 'cleared' : 'due',
      })),
      session,
    );
    return { changed: changing.length };
  });
}

export const listDuesChanges = (query: { page: number; pageSize: number }): Promise<Page<AuditEntryDto>> =>
  listAuditEntries({ action: { $in: ['dues.change'] } }, query);
