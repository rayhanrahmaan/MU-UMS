import type { VerificationDto } from '@ums/shared';
import { logger } from '../../config/logger';
import { notFound } from '../../utils/errors';
import { isSealValid } from './seal';
import { TranscriptModel } from './transcript.model';

/** Public. The random token is the only key, and the answer holds nothing that is not on the paper. */
export async function verifyTranscript(token: string): Promise<VerificationDto> {
  // Random tokens have 22 letters. Anything else cannot exist.
  const transcript = /^[\w-]{22}$/.test(token) ? await TranscriptModel.findOne({ verifyToken: token }).lean() : null;
  if (!transcript) throw notFound('This transcript');

  const { serial, issuedAt, snapshot, status, endedAt, pdfHash } = transcript;
  const isIntact = isSealValid({ serial, issuedAt, snapshot }, transcript.seal);
  if (!isIntact) logger.error({ serial }, 'A transcript does not match its seal');
  const showsRecord = isIntact && status !== 'revoked';
  return {
    status: isIntact ? status : 'broken',
    serial,
    issuedAt: issuedAt.toISOString(),
    endedAt: endedAt?.toISOString() ?? null,
    studentName: snapshot.student.name,
    studentId: snapshot.student.studentId,
    record: showsRecord ? snapshot : null,
    pdfHash: showsRecord ? pdfHash : null,
  };
}
