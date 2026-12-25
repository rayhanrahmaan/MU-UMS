import type { Types } from 'mongoose';
import { RoutineModel } from './routine.model';
import { RoutineEntryModel } from './routineEntry.model';

type Id = Types.ObjectId | string;

/** Archived routines are history, so they do not block changes. */
const currentRoutines = () => RoutineModel.distinct('_id', { status: { $in: ['draft', 'published'] } });

export async function isSectionPlaced(sections: Id[]): Promise<boolean> {
  if (sections.length === 0) return false;
  const routine = { $in: await currentRoutines() };
  return Boolean(await RoutineEntryModel.exists({ section: { $in: sections }, routine }));
}

export async function isRoomUsed(room: Id): Promise<boolean> {
  return Boolean(await RoutineEntryModel.exists({ room, routine: { $in: await currentRoutines() } }));
}

export async function isSemesterPlanned(semester: Id): Promise<boolean> {
  const routines = await RoutineModel.distinct('_id', { semester });
  return Boolean(await RoutineEntryModel.exists({ routine: { $in: routines } }));
}
