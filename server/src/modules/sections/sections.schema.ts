import { z } from 'zod';
import { TOTAL_MARKS } from '@ums/shared';
import { objectId, pageQuery } from '../../utils/validation';

export const listSectionsQuery = pageQuery.extend({
  semester: objectId,
  cohort: objectId.optional(),
  archived: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
});
export type ListSectionsQuery = z.infer<typeof listSectionsQuery>;

const sectionFields = z.object({
  label: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,5}$/, 'Use 1 to 5 letters or numbers, for example A'),
  teacher: objectId,
  cohort: objectId.nullable(),
  capacity: z.number('Enter a number').int('Enter a whole number').min(1).max(500),
  markDistribution: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Name every part').max(40),
        max: z.number('Enter a number').int('Enter a whole number').min(1).max(TOTAL_MARKS),
      }),
    )
    .min(1)
    .max(8)
    .refine((parts) => parts.reduce((sum, part) => sum + part.max, 0) === TOTAL_MARKS, {
      message: `The parts must add up to ${TOTAL_MARKS}`,
    })
    .refine((parts) => new Set(parts.map((part) => part.name.toLowerCase())).size === parts.length, {
      message: 'Give every part a different name',
    }),
});

export const createSectionSchema = sectionFields.extend({ semester: objectId, course: objectId });
/** The course and the semester stay fixed, because enrollments copy them. */
export const updateSectionSchema = sectionFields;
export type CreateSectionInput = z.output<typeof createSectionSchema>;
export type UpdateSectionInput = z.output<typeof updateSectionSchema>;

export const archiveSectionSchema = z.object({ isArchived: z.boolean() });
