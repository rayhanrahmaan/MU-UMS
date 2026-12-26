import { z } from 'zod';
import { objectId } from '../../utils/validation';

export const issueSchema = z.object({
  student: objectId,
  /** The user has seen that the QR code will stop working. */
  acceptAddress: z.boolean().default(false),
});
export type IssueInput = z.output<typeof issueSchema>;

export const revokeSchema = z.object({
  reason: z.string().trim().min(5, 'Write a reason with at least 5 characters').max(300),
});
