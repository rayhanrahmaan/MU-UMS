import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid record');
export const idParams = z.object({ id: objectId });

export const pageQuery = z.object({
  search: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/** Makes user input safe to place inside a regular expression. */
export const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
