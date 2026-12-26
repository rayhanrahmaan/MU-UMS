export const TRANSCRIPT_STATUSES = ['valid', 'superseded', 'revoked'] as const;
export type TranscriptStatus = (typeof TRANSCRIPT_STATUSES)[number];

export interface TranscriptCourse {
  code: string;
  title: string;
  credits: number;
  grade: string;
  gradePoint: number;
}

export interface TranscriptSemester {
  name: string;
  credits: number;
  gpa: number;
  /** CGPA at the end of this semester. */
  cgpa: number;
  courses: TranscriptCourse[];
}

/** The published results at the moment of issue. It never changes after that. */
export interface TranscriptSnapshot {
  student: { name: string; studentId: string; program: string; batch: number; cohort: string };
  /** Oldest first. */
  semesters: TranscriptSemester[];
  cgpa: number;
  completedCredits: number;
  totalCredits: number;
}

/** Where the QR code of a new transcript would lead. */
export interface PublicAddress {
  origin: string;
  /** `local` works only on this computer or network. `temporary` stops working when the tunnel closes. */
  kind: 'permanent' | 'temporary' | 'local';
}

export interface TranscriptDto {
  id: string;
  serial: string;
  status: TranscriptStatus;
  issuedAt: string;
  issuedBy: string;
  /** When it was superseded or revoked. */
  endedAt: string | null;
  revokeReason: string | null;
  student: { id: string; studentId: string; name: string };
  /** Path of the public page, without the host. */
  verifyPath: string;
}

export interface TranscriptStudent {
  id: string;
  studentId: string;
  name: string;
  program: string;
  cohort: string;
  /** Serial of the transcript that is valid now. */
  validSerial: string | null;
}

export interface TranscriptPreviewDto {
  /** Null while the student has no published results. */
  snapshot: TranscriptSnapshot | null;
  student: { id: string; studentId: string; name: string };
  address: PublicAddress;
  /** Newest first. */
  transcripts: TranscriptDto[];
}

/** What a student sees about an own transcript. */
export type OwnTranscriptDto = Pick<TranscriptDto, 'id' | 'serial' | 'status' | 'issuedAt' | 'endedAt' | 'verifyPath'>;

export interface VerificationDto {
  /** `broken` means that the stored record no longer matches its seal. */
  status: TranscriptStatus | 'broken';
  serial: string;
  issuedAt: string;
  endedAt: string | null;
  studentName: string;
  studentId: string;
  /** Left out for a revoked or broken transcript. */
  record: TranscriptSnapshot | null;
  /** SHA-256 of the official PDF as hex. */
  pdfHash: string | null;
}
