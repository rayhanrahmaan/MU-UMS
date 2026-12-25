import { z } from 'zod';
import { objectId } from '../../utils/validation';

export const listRoutinesQuery = z.object({ semester: objectId });
export const createRoutineSchema = z.object({
  semester: objectId,
  /** Starts the draft with the classes of this routine. */
  copyFrom: objectId.optional(),
});

const position = {
  room: objectId,
  day: z.number().int().min(0).max(6),
  startPeriod: z.number().int().min(0).max(11),
};
export const placeSchema = z.object({ section: objectId, meetingIndex: z.number().int().min(0).max(3), ...position });
export const moveSchema = z.object(position);
export const swapSchema = z.object({ first: objectId, second: objectId });
export const lockSchema = z.object({ isLocked: z.boolean() });
export const publishSchema = z.object({
  /** The admin has seen that some classes have no place. */
  acceptUnplaced: z.boolean().default(false),
});

export const entryParams = z.object({ id: objectId, entryId: objectId });

export type PlaceInput = z.output<typeof placeSchema>;
export type MoveInput = z.output<typeof moveSchema>;
