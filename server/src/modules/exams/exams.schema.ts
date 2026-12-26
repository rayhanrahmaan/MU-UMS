import { z } from 'zod';
import { TIME_PATTERN, toMinutes } from '@ums/shared';
import { objectId } from '../../utils/validation';

const time = z.string().regex(TIME_PATTERN, 'Choose a time');

export const examSchema = z
  .object({ date: z.iso.date('Choose a date'), start: time, end: time, room: objectId })
  .refine(({ start, end }) => toMinutes(start) < toMinutes(end), {
    path: ['end'],
    message: 'The exam must end after it starts',
  });
export type ExamInput = z.output<typeof examSchema>;
