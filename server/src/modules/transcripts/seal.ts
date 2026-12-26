import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { TranscriptSnapshot } from '@ums/shared';
import { env } from '../../config/env';

/** JSON with sorted keys, so the same content always gives the same text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export interface SealedContent {
  serial: string;
  issuedAt: Date;
  snapshot: TranscriptSnapshot;
}

export function createSeal({ serial, issuedAt, snapshot }: SealedContent): string {
  return createHmac('sha256', env.TRANSCRIPT_SECRET)
    .update(canonicalJson({ serial, issuedAt: issuedAt.toISOString(), snapshot }))
    .digest('hex');
}

/** False when somebody changed the record in the database without the secret. */
export function isSealValid(content: SealedContent, seal: string): boolean {
  const expected = Buffer.from(createSeal(content), 'hex');
  const actual = Buffer.from(seal, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const hashPdf = (pdf: Buffer) => createHash('sha256').update(pdf).digest('hex');
