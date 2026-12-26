import { model, Schema, type Types } from 'mongoose';
import { TRANSCRIPT_STATUSES, type TranscriptSnapshot, type TranscriptStatus } from '@ums/shared';

export interface Transcript {
  _id: Types.ObjectId;
  serial: string;
  /** Random and part of the QR link. A serial can be guessed, so it never opens a record. */
  verifyToken: string;
  student: Types.ObjectId;
  snapshot: TranscriptSnapshot;
  /** The grade from each section. A published change is compared with it. */
  grades: { section: Types.ObjectId; grade: string }[];
  /** HMAC-SHA256 of the serial, the date and the snapshot. */
  seal: string;
  pdf: Buffer;
  /** SHA-256 of the PDF as hex. */
  pdfHash: string;
  status: TranscriptStatus;
  issuedBy: Types.ObjectId;
  issuedAt: Date;
  /** When it was superseded or revoked. */
  endedAt: Date | null;
  revokeReason: string | null;
}

const transcriptSchema = new Schema<Transcript>(
  {
    serial: { type: String, required: true, unique: true },
    verifyToken: { type: String, required: true, unique: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    // Fixed at the moment of issue. No code path updates it.
    snapshot: { type: Schema.Types.Mixed, required: true, immutable: true },
    grades: {
      type: [
        new Schema(
          {
            section: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
            grade: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      required: true,
    },
    seal: { type: String, required: true, immutable: true },
    // Large, so a normal query leaves it out.
    pdf: { type: Buffer, required: true, select: false, immutable: true },
    pdfHash: { type: String, required: true, immutable: true },
    status: { type: String, enum: TRANSCRIPT_STATUSES, default: 'valid' },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    issuedAt: { type: Date, required: true, immutable: true },
    endedAt: { type: Date, default: null },
    revokeReason: { type: String, default: null },
  },
  { timestamps: true },
);
// A student has at most one valid transcript.
transcriptSchema.index({ student: 1 }, { unique: true, partialFilterExpression: { status: 'valid' } });
transcriptSchema.index({ student: 1, issuedAt: -1 });
transcriptSchema.index({ issuedAt: -1 });
transcriptSchema.index({ 'grades.section': 1, status: 1 });

export const TranscriptModel = model<Transcript>('Transcript', transcriptSchema);
