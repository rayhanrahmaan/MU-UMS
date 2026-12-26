import { randomBytes } from 'node:crypto';
import type { Types } from 'mongoose';
import {
  campusNow,
  university,
  type OwnTranscriptDto,
  type Page,
  type TranscriptDto,
  type TranscriptPreviewDto,
  type TranscriptStudent,
} from '@ums/shared';
import { inTransaction } from '../../config/db';
import { describePublicAddress } from '../../config/publicAddress';
import { renderTranscript } from '../../documents/transcript.pdf';
import type { CurrentUser } from '../../middleware/auth';
import { AppError, conflict, notFound } from '../../utils/errors';
import { escapeRegex } from '../../utils/validation';
import { logChanges } from '../audit/audit.service';
import { requireStudent } from '../registration/registration.service';
import { SectionModel } from '../sections/section.model';
import { StudentModel } from '../users/student.model';
import { toUserDtos } from '../users/user.dto';
import { UserModel, type User } from '../users/user.model';
import { canonicalJson, createSeal, hashPdf } from './seal';
import { createSnapshot } from './snapshot.service';
import { TranscriptModel, type Transcript } from './transcript.model';
import type { IssueInput } from './transcripts.schema';

const ISSUE_ATTEMPTS = 5;

type TranscriptWithStudent = Omit<Transcript, 'student'> & {
  student: { _id: Types.ObjectId; studentId: string; name: string };
};

const verifyPath = (token: string) => `/verify/${token}`;

/** Never contains the snapshot, the seal or the PDF. */
async function toDtos(items: TranscriptWithStudent[]): Promise<TranscriptDto[]> {
  const users = await UserModel.find({ _id: { $in: items.map((item) => item.issuedBy) } }).lean<User[]>();
  const nameOf = new Map((await toUserDtos(users)).map((user) => [user.id, user.name]));
  return items.map((item) => ({
    id: item._id.toString(),
    serial: item.serial,
    status: item.status,
    issuedAt: item.issuedAt.toISOString(),
    issuedBy: nameOf.get(item.issuedBy.toString()) ?? 'Unknown user',
    endedAt: item.endedAt?.toISOString() ?? null,
    revokeReason: item.revokeReason,
    student: { id: item.student._id.toString(), studentId: item.student.studentId, name: item.student.name },
    verifyPath: verifyPath(item.verifyToken),
  }));
}

export async function listTranscripts(page: number, pageSize: number): Promise<Page<TranscriptDto>> {
  const [items, total] = await Promise.all([
    TranscriptModel.find({}, '-snapshot')
      .sort({ issuedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('student', 'studentId name')
      .lean<TranscriptWithStudent[]>(),
    TranscriptModel.countDocuments(),
  ]);
  return { items: await toDtos(items), total, page, pageSize };
}

/** Registrar staff cannot open the user list, so this search returns only what a transcript needs. */
export async function searchStudents(query: {
  search: string;
  page: number;
  pageSize: number;
}): Promise<Page<TranscriptStudent>> {
  const { search, page, pageSize } = query;
  const pattern = new RegExp(escapeRegex(search), 'i');
  const filter = search ? { $or: [{ studentId: pattern }, { name: pattern }] } : {};
  const [students, total] = await Promise.all([
    StudentModel.find(filter, 'studentId name program cohort')
      .sort({ studentId: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('program', 'name')
      .populate('cohort', 'label')
      .lean<
        { _id: Types.ObjectId; studentId: string; name: string; program: { name: string }; cohort: { label: string } }[]
      >(),
    StudentModel.countDocuments(filter),
  ]);
  const valid = await TranscriptModel.find(
    { student: { $in: students.map((item) => item._id) }, status: 'valid' },
    'student serial',
  ).lean();
  const serialOf = new Map(valid.map((item) => [item.student.toString(), item.serial]));
  return {
    items: students.map((item) => ({
      id: item._id.toString(),
      studentId: item.studentId,
      name: item.name,
      program: item.program.name,
      cohort: item.cohort.label,
      validSerial: serialOf.get(item._id.toString()) ?? null,
    })),
    total,
    page,
    pageSize,
  };
}

export async function getPreview(studentId: string): Promise<TranscriptPreviewDto> {
  const [{ student, snapshot }, transcripts] = await Promise.all([
    createSnapshot(studentId),
    TranscriptModel.find({ student: studentId }, '-snapshot')
      .sort({ issuedAt: -1 })
      .populate('student', 'studentId name')
      .lean<TranscriptWithStudent[]>(),
  ]);
  return {
    snapshot,
    student: { id: student._id.toString(), studentId: student.studentId, name: student.name },
    address: describePublicAddress(),
    transcripts: await toDtos(transcripts),
  };
}

/** The next serial of the year, such as MU-TR-2026-00001. The unique index stops a double use. */
async function nextSerial(now: Date): Promise<string> {
  const prefix = `${university.shortName}-TR-${campusNow(now.getTime()).date.slice(0, 4)}-`;
  const last = await TranscriptModel.findOne({ serial: { $regex: `^${prefix}` } }, 'serial')
    .sort({ serial: -1 })
    .lean();
  const number = last ? Number(last.serial.slice(prefix.length)) + 1 : 1;
  return prefix + String(number).padStart(5, '0');
}

async function tryIssue(actor: Types.ObjectId, studentId: string): Promise<void> {
  const issuedAt = new Date();
  const [{ student, snapshot, grades }, serial] = await Promise.all([createSnapshot(studentId), nextSerial(issuedAt)]);
  if (!snapshot) throw conflict('This student has no published results yet');

  const verifyToken = randomBytes(16).toString('base64url');
  const { origin } = describePublicAddress();
  const pdf = await renderTranscript({ serial, issuedAt, snapshot, verifyUrl: origin + verifyPath(verifyToken) });

  await inTransaction(async (session) => {
    // Touches each section, so a result that is published at this moment conflicts with this transaction.
    const sections = grades.map((item) => item.section);
    const locked = await SectionModel.updateMany(
      { _id: { $in: sections }, resultStatus: 'published' },
      { $inc: { marksRevision: 1 } },
      { session },
    );
    const current = await createSnapshot(studentId, session);
    if (locked.matchedCount !== sections.length || canonicalJson(current.snapshot) !== canonicalJson(snapshot)) {
      throw conflict('A result of this student changed a moment ago. Check the preview and issue again');
    }

    const replaced = await TranscriptModel.findOneAndUpdate(
      { student: student._id, status: 'valid' },
      { status: 'superseded', endedAt: issuedAt },
      { session },
    ).lean();
    await TranscriptModel.create(
      [
        {
          serial,
          verifyToken,
          student: student._id,
          snapshot,
          grades,
          seal: createSeal({ serial, issuedAt, snapshot }),
          pdf,
          pdfHash: hashPdf(pdf),
          issuedBy: actor,
          issuedAt,
        },
      ],
      { session },
    );
    const entry = { actor, section: null, student: student._id, part: null };
    await logChanges(
      [
        ...(replaced
          ? [
              {
                ...entry,
                action: 'transcript.supersede' as const,
                subject: replaced.serial,
                before: 'valid',
                after: 'superseded',
              },
            ]
          : []),
        { ...entry, action: 'transcript.issue' as const, subject: serial, before: null, after: 'valid' },
      ],
      session,
    );
  });
}

/** Issues a transcript. The one that was valid before becomes superseded in the same transaction. */
export async function issueTranscript(
  actor: Types.ObjectId,
  { student, acceptAddress }: IssueInput,
): Promise<TranscriptPreviewDto> {
  if (describePublicAddress().kind !== 'permanent' && !acceptAddress) {
    throw new AppError(409, 'TEMPORARY_ADDRESS', 'The QR code of this transcript would stop working later');
  }
  for (let attempt = 1; ; attempt += 1) {
    try {
      await tryIssue(actor, student);
      return await getPreview(student);
    } catch (error) {
      // Two people issued at the same time and got the same serial.
      const isDuplicate = (error as { code?: unknown }).code === 11000;
      if (!isDuplicate || attempt === ISSUE_ATTEMPTS) throw error;
    }
  }
}

/** Cannot be undone. A new transcript can be issued instead. */
export async function revokeTranscript(actor: Types.ObjectId, id: string, reason: string): Promise<TranscriptPreviewDto> {
  const student = await inTransaction(async (session) => {
    const before = await TranscriptModel.findOneAndUpdate(
      { _id: id, status: { $ne: 'revoked' } },
      { status: 'revoked', endedAt: new Date(), revokeReason: reason },
      { session, projection: 'student serial status' },
    ).lean();
    if (!before) {
      if (await TranscriptModel.exists({ _id: id }).session(session)) throw conflict('This transcript is already revoked');
      throw notFound('Transcript');
    }
    await logChanges(
      [
        {
          actor,
          action: 'transcript.revoke',
          section: null,
          student: before.student,
          part: null,
          subject: before.serial,
          before: before.status,
          after: 'revoked',
        },
      ],
      session,
    );
    return before.student;
  });
  return getPreview(student.toString());
}

export async function listOwnTranscripts(user: Types.ObjectId): Promise<OwnTranscriptDto[]> {
  const student = await requireStudent(user);
  const items = await TranscriptModel.find({ student: student._id }, 'serial status issuedAt endedAt verifyToken')
    .sort({ issuedAt: -1 })
    .lean();
  return items.map((item) => ({
    id: item._id.toString(),
    serial: item.serial,
    status: item.status,
    issuedAt: item.issuedAt.toISOString(),
    endedAt: item.endedAt?.toISOString() ?? null,
    verifyPath: verifyPath(item.verifyToken),
  }));
}

/** The stored file. A student gets only an own transcript that is still valid. */
export async function getPdf(user: CurrentUser, id: string): Promise<{ serial: string; pdf: Buffer }> {
  // Not `lean`, because only the model turns the stored value into a Buffer.
  const transcript = await TranscriptModel.findById(id).select('+pdf serial student status');
  if (!transcript) throw notFound('Transcript');
  if (user.role === 'student') {
    const student = await requireStudent(user.id);
    // The same answer as for a missing record, so nobody can test which IDs exist.
    if (!transcript.student.equals(student._id)) throw notFound('Transcript');
    if (transcript.status !== 'valid') throw conflict('This transcript is no longer valid. Ask the registrar for a new one');
  }
  return { serial: transcript.serial, pdf: transcript.pdf };
}
