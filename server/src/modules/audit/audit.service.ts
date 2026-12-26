import type { ClientSession, Types } from 'mongoose';
import type { AuditAction, AuditEntryDto, Page } from '@ums/shared';
import { toUserDtos } from '../users/user.dto';
import { UserModel, type User } from '../users/user.model';
import { AuditLogModel, type AuditLog } from './auditLog.model';

export type NewAuditEntry = Omit<AuditLog, '_id' | 'createdAt'>;

/** Runs in the transaction of the change, so a change and its entry are saved together or not at all. */
export async function logChanges(entries: NewAuditEntry[], session: ClientSession): Promise<void> {
  if (entries.length > 0) await AuditLogModel.insertMany(entries, { session });
}

type EntryWithStudent = Omit<AuditLog, 'student'> & { student: { studentId: string; name: string } | null };

/** The changes that match the filter, newest first. */
export async function listAuditEntries(
  filter: { section?: Types.ObjectId; action: { $in: AuditAction[] } },
  { page, pageSize }: { page: number; pageSize: number },
): Promise<Page<AuditEntryDto>> {
  const [entries, total] = await Promise.all([
    AuditLogModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('student', 'studentId name')
      .lean<EntryWithStudent[]>(),
    AuditLogModel.countDocuments(filter),
  ]);
  const actors = await UserModel.find({ _id: { $in: entries.map((entry) => entry.actor) } }).lean<User[]>();
  const nameOf = new Map((await toUserDtos(actors)).map((user) => [user.id, user.name]));
  return {
    items: entries.map((entry) => ({
      id: entry._id.toString(),
      actor: nameOf.get(entry.actor.toString()) ?? 'Unknown user',
      action: entry.action,
      student: entry.student && { studentId: entry.student.studentId, name: entry.student.name },
      part: entry.part,
      subject: entry.subject ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
      at: entry.createdAt.toISOString(),
    })),
    total,
    page,
    pageSize,
  };
}
