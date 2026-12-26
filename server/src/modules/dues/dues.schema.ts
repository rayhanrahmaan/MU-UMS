import { z } from 'zod';
import { DUES_STATES } from '@ums/shared';
import { objectId, pageQuery } from '../../utils/validation';

export const listDuesQuery = pageQuery.extend({
  cohort: objectId.optional(),
  state: z.enum(DUES_STATES).optional(),
});
export type ListDuesQuery = z.output<typeof listDuesQuery>;

export const changeDuesSchema = z.object({
  students: z.array(objectId).min(1, 'Choose at least one student').max(200, 'Choose at most 200 students'),
  isCleared: z.boolean(),
});
export type ChangeDuesInput = z.output<typeof changeDuesSchema>;
