import { z } from 'zod';
import { ATTENDANCE_STATUSES } from '@ums/shared';
import { objectId } from '../../utils/validation';

export const startSessionSchema = z.object({
  section: objectId,
  startPeriod: z.number('Choose a period').int().min(0).max(23),
});
export type StartSessionInput = z.output<typeof startSessionSchema>;

export const recordParams = z.object({ id: objectId, student: objectId });
export const setStatusSchema = z.object({ status: z.enum(ATTENDANCE_STATUSES) });

export const scanSchema = z.object({
  token: z.string().min(1).max(100),
  /** A random value that the browser of the student keeps. */
  deviceId: z.string().regex(/^[a-f\d]{32}$/, 'This device could not be identified. Reload the page'),
});
export type ScanInput = z.output<typeof scanSchema>;
