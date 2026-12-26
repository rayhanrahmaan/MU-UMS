import type { Types } from 'mongoose';
import type { ScanResultDto } from '@ums/shared';
import { AppError } from '../../utils/errors';
import { EnrollmentModel } from '../registration/enrollment.model';
import { requireStudent } from '../registration/registration.service';
import { sectionNameRefs, toSectionName, type NamedSection } from '../sections/access';
import { SectionModel } from '../sections/section.model';
import type { ScanInput } from './attendance.schema';
import { announceMarked } from './attendance.live';
import { lateFrom, toEntry } from './attendance.service';
import { hashDevice, isCurrentToken, parseQrToken } from './qrToken';
import { AttendanceRecordModel, type AttendanceRecord } from './record.model';
import { AttendanceSessionModel, type AttendanceSession } from './session.model';

const expired = () => new AppError(410, 'QR_EXPIRED', 'This code has expired. Scan the code on the screen again');
const closed = () => new AppError(409, 'ATTENDANCE_CLOSED', 'Attendance for this class is closed. Talk to your teacher');

/** Marks the signed-in student. The order of the checks decides which message a student sees. */
export async function scan(user: Types.ObjectId, { token, deviceId }: ScanInput): Promise<ScanResultDto> {
  const student = await requireStudent(user);
  const parsed = parseQrToken(token);
  if (!parsed) throw new AppError(400, 'QR_INVALID', 'This is not an attendance code');

  const session = await AttendanceSessionModel.findById(parsed.sessionId)
    .select('+secret')
    .lean<AttendanceSession>();
  // An unknown session and a wrong signature get the same answer.
  if (!session || !isCurrentToken(parsed, session.secret)) throw expired();
  const now = new Date();
  if (session.status !== 'open' || session.autoCloseAt <= now) throw closed();

  const [section, isEnrolled] = await Promise.all([
    SectionModel.findById(session.section).populate(sectionNameRefs).lean<NamedSection>(),
    EnrollmentModel.exists({ section: session.section, student: student._id, status: 'enrolled' }),
  ]);
  const { name, courseTitle } = toSectionName(section!);
  if (!isEnrolled) throw new AppError(403, 'NOT_ENROLLED', `You are not registered in ${name}`);

  const toResult = (record: Pick<AttendanceRecord, 'status' | 'markedAt'>, wasMarked: boolean): ScanResultDto => ({
    status: record.status,
    section: name,
    courseTitle,
    markedAt: record.markedAt.toISOString(),
    wasMarked,
  });

  try {
    const record = await AttendanceRecordModel.create({
      session: session._id,
      student: student._id,
      status: now >= lateFrom(session.openedAt) ? 'late' : 'present',
      method: 'qr',
      deviceHash: hashDevice(session._id.toString(), deviceId),
      markedAt: now,
    });
    announceMarked(session._id.toString(), toEntry(student, record));
    return toResult(record, false);
  } catch (error) {
    if ((error as { code?: unknown }).code !== 11000) throw error;
    // The unique indexes decide, also when two requests arrive together.
    const existing = await AttendanceRecordModel.findOne({
      session: session._id,
      student: student._id,
    }).lean<AttendanceRecord>();
    if (!existing) {
      throw new AppError(
        409,
        'DEVICE_USED',
        'This phone already marked another student in this class. Use your own phone or ask your teacher',
      );
    }
    // The class closed while this request was on its way.
    if (existing.method === 'auto') throw closed();
    return toResult(existing, true);
  }
}
