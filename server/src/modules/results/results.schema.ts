import { z } from 'zod';
import { RESULT_ACTIONS } from '@ums/shared';
import { objectId } from '../../utils/validation';

export const saveMarksSchema = z.object({
  marks: z
    .array(
      z.object({
        enrollment: objectId,
        part: z.string().min(1).max(40),
        score: z.number('Enter a number').nullable(),
      }),
    )
    .min(1)
    .max(500),
});

export const actionParams = z.object({ id: objectId, action: z.enum(RESULT_ACTIONS) });
