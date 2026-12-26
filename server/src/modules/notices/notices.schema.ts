import { z } from 'zod';
import { campusNow, NOTICE_CATEGORIES, ROLES } from '@ums/shared';
import { objectId } from '../../utils/validation';

const text = (max: number) =>
  z.string().trim().min(1, 'This field is required').max(max, `Use at most ${max} characters`);

const content = {
  title: text(140),
  category: z.enum(NOTICE_CATEGORIES, 'Choose a category'),
  body: text(4000),
  expiresOn: z.iso
    .date('Choose a date')
    .refine((date) => date >= campusNow().date, 'Choose today or a later day')
    .nullable(),
};

/** Each audience asks only for its own target. */
export const createNoticeSchema = z.discriminatedUnion(
  'audience',
  [
    z.object({ ...content, audience: z.literal('public') }),
    z.object({ ...content, audience: z.literal('everyone') }),
    z.object({ ...content, audience: z.literal('role'), role: z.enum(ROLES, 'Choose a role') }),
    z.object({ ...content, audience: z.literal('department'), department: objectId }),
    z.object({ ...content, audience: z.literal('section'), section: objectId }),
  ],
  { error: 'Choose who gets the notice' },
);
export type CreateNoticeInput = z.output<typeof createNoticeSchema>;

/** The audience is fixed, because the first readers already have the notice. */
export const updateNoticeSchema = z.object(content);
export type UpdateNoticeInput = z.output<typeof updateNoticeSchema>;

const moment = z.iso.datetime('Choose a date and time').transform((value) => new Date(value));

export const eventSchema = z
  .object({
    title: text(140),
    place: text(120),
    startsAt: moment,
    endsAt: moment,
    isPublic: z.enum(['yes', 'no'], 'Choose who sees the event').transform((value) => value === 'yes'),
  })
  .refine(({ startsAt, endsAt }) => startsAt < endsAt, {
    path: ['endsAt'],
    message: 'The event must end after it starts',
  });
