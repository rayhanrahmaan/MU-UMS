import type { ClientSession } from 'mongoose';
import {
  createClashChecker,
  findUnplaced,
  slotKeysFor,
  type BoardEntry,
  type Problem,
  type PublishCheckDto,
  type RoutineBoardDto,
  type RoutineDto,
} from '@ums/shared';
import { inTransaction } from '../../config/db';
import { AppError, conflict, notFound } from '../../utils/errors';
import { SemesterModel, type Semester } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import {
  countUnplaced,
  findAllClashes,
  loadBoard,
  loadBoardFrame,
  loadEntries,
  toBoardDto,
  toRoutineDto,
} from './board.service';
import { RoutineModel, type Routine } from './routine.model';
import { RoutineEntryModel, type RoutineEntry } from './routineEntry.model';
import type { MoveInput, PlaceInput } from './routine.schema';

const isDuplicateKey = (error: unknown) => (error as { code?: unknown }).code === 11000;

const clashError = (problems: Problem[]) =>
  new AppError(409, 'ROUTINE_CLASH', problems[0]!.message, problems.map((problem) => problem.message));

export async function listRoutines(semesterId: string): Promise<RoutineDto[]> {
  const semester = await SemesterModel.findById(semesterId).lean<Semester>();
  if (!semester) throw notFound('Semester');
  const routines = await RoutineModel.find({ semester: semesterId }).sort({ createdAt: -1 }).lean<Routine[]>();
  return routines.map((routine) => toRoutineDto(routine, semester));
}

export async function requireRoutine(id: string): Promise<Routine> {
  const routine = await RoutineModel.findById(id).lean<Routine>();
  if (!routine) throw notFound('Routine');
  return routine;
}

export const getBoard = async (id: string) => loadBoard(await requireRoutine(id));

/** Starts an empty draft, or a copy of another routine of the same semester. */
export async function createDraft(semesterId: string, copyFrom?: string): Promise<RoutineBoardDto> {
  const semester = await SemesterModel.exists({ _id: semesterId, isArchived: false });
  if (!semester) throw notFound('Semester');

  const draft = await inTransaction(async (session) => {
    const [created] = await RoutineModel.create([{ semester: semesterId }], { session });
    if (copyFrom) {
      const source = await RoutineModel.exists({ _id: copyFrom, semester: semesterId }).session(session);
      if (!source) throw notFound('The routine to copy');
      const entries = await RoutineEntryModel.find({ routine: copyFrom }).session(session).lean<RoutineEntry[]>();
      if (entries.length > 0) {
        await RoutineEntryModel.insertMany(
          entries.map(({ section, meetingIndex, teacher, cohort, room, day, startPeriod, length, isLocked, slotKeys }) => ({
            routine: created!._id,
            section,
            meetingIndex,
            teacher,
            cohort,
            room,
            day,
            startPeriod,
            length,
            isLocked,
            slotKeys,
          })),
          { session },
        );
      }
    }
    return created!.toObject();
  });
  return loadBoard(draft);
}

interface Edit {
  board: Pick<RoutineBoardDto, 'week' | 'sections' | 'rooms' | 'entries'>;
  routine: Routine;
  session: ClientSession;
}

/**
 * Runs one change on a draft. Raising the revision first makes two edits at the same moment
 * conflict, so each edit checks clashes against the result of the one before it.
 */
export async function editDraft(id: string, change: (edit: Edit) => Promise<void>): Promise<RoutineBoardDto> {
  const frame = await loadBoardFrame((await requireRoutine(id)).semester);
  try {
    return await inTransaction(async (session) => {
      const routine = await RoutineModel.findOneAndUpdate(
        { _id: id, status: 'draft' },
        { $inc: { revision: 1 } },
        { session, returnDocument: 'after' },
      ).lean<Routine>();
      if (!routine) throw conflict('Only a draft can change. Make a new draft from this routine first');

      const { week, sections, rooms } = frame;
      const entries = await loadEntries(routine._id, session);
      await change({ board: { week, sections, rooms, entries }, routine, session });
      return toBoardDto(routine, frame, await loadEntries(routine._id, session));
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw conflict('Another change just took this teacher, room or Batch-Section slot. Look at the grid and try again');
    }
    throw error;
  }
}

function requireEntry(entries: BoardEntry[], id: string): BoardEntry {
  const entry = entries.find((item) => item.id === id);
  if (!entry) throw notFound('This class');
  return entry;
}

function requireUnlocked(entry: BoardEntry) {
  if (entry.isLocked) throw conflict('This class is locked. Unlock it first');
}

export function placeClass(id: string, input: PlaceInput): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, routine, session }) => {
    const { section: sectionId, meetingIndex, room, day, startPeriod } = input;
    const isOpen = findUnplaced(board).some(
      (item) => item.sectionId === sectionId && item.meetingIndex === meetingIndex,
    );
    if (!isOpen) throw conflict('All weekly classes of this kind already have a place');

    const problems = createClashChecker(board).check({ sectionId, meetingIndex }, { day, startPeriod }, room);
    if (problems.length > 0) throw clashError(problems);

    const section = board.sections.find((item) => item.id === sectionId)!;
    const { length } = section.meetings[meetingIndex]!;
    await RoutineEntryModel.create(
      [
        {
          routine: routine._id,
          section: sectionId,
          meetingIndex,
          teacher: section.teacher.id,
          cohort: section.cohort?.id ?? null,
          room,
          day,
          startPeriod,
          length,
          slotKeys: slotKeysFor(day, startPeriod, length),
        },
      ],
      { session },
    );
  });
}

export function moveClass(id: string, entryId: string, input: MoveInput): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, session }) => {
    const entry = requireEntry(board.entries, entryId);
    requireUnlocked(entry);
    const { room, day, startPeriod } = input;
    const problems = createClashChecker(board).check({ ...entry, entryId }, { day, startPeriod }, room);
    if (problems.length > 0) throw clashError(problems);
    await RoutineEntryModel.updateOne(
      { _id: entryId },
      { room, day, startPeriod, slotKeys: slotKeysFor(day, startPeriod, entry.length) },
      { session },
    );
  });
}

export function swapClasses(id: string, firstId: string, secondId: string): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, session }) => {
    const first = requireEntry(board.entries, firstId);
    const second = requireEntry(board.entries, secondId);
    const { problem, firstRoomId, secondRoomId } = createClashChecker(board).checkSwap(first, second);
    if (problem) throw clashError([problem]);

    // The first class leaves its slots for a moment, so the unique indexes accept the second one there.
    await RoutineEntryModel.updateOne({ _id: firstId }, { slotKeys: [`swap-${firstId}`] }, { session });
    await RoutineEntryModel.updateOne(
      { _id: secondId },
      {
        room: secondRoomId!,
        day: first.day,
        startPeriod: first.startPeriod,
        slotKeys: slotKeysFor(first.day, first.startPeriod, second.length),
      },
      { session },
    );
    await RoutineEntryModel.updateOne(
      { _id: firstId },
      {
        room: firstRoomId!,
        day: second.day,
        startPeriod: second.startPeriod,
        slotKeys: slotKeysFor(second.day, second.startPeriod, first.length),
      },
      { session },
    );
  });
}

export function setClassLocked(id: string, entryId: string, isLocked: boolean): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, session }) => {
    requireEntry(board.entries, entryId);
    await RoutineEntryModel.updateOne({ _id: entryId }, { isLocked }, { session });
  });
}

/** Takes a class out of the week. It goes back to the list of classes without a place. */
export function removeClass(id: string, entryId: string): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, session }) => {
    requireUnlocked(requireEntry(board.entries, entryId));
    await RoutineEntryModel.deleteOne({ _id: entryId }, { session });
  });
}

/** Counts registered students who would have two classes at the same time in this routine. */
async function countStudentsWithClash({ routine, entries }: RoutineBoardDto): Promise<number> {
  const slotsBySection = new Map<string, string[]>();
  for (const { sectionId, day, startPeriod, length } of entries) {
    const keys = slotKeysFor(day, startPeriod, length);
    slotsBySection.set(sectionId, [...(slotsBySection.get(sectionId) ?? []), ...keys]);
  }
  const enrollments = await EnrollmentModel.find(
    { semester: routine.semester.id, status: 'enrolled' },
    'student section',
  ).lean();
  const slotsByStudent = new Map<string, string[]>();
  for (const { student, section } of enrollments) {
    const key = student.toString();
    const slots = slotsBySection.get(section.toString()) ?? [];
    slotsByStudent.set(key, [...(slotsByStudent.get(key) ?? []), ...slots]);
  }
  return [...slotsByStudent.values()].filter((slots) => new Set(slots).size < slots.length).length;
}

export async function getPublishCheck(id: string): Promise<PublishCheckDto> {
  const board = await getBoard(id);
  return {
    clashes: findAllClashes(board).map((problem) => problem.message),
    unplaced: countUnplaced(board),
    studentsWithClash: await countStudentsWithClash(board),
  };
}

/** Makes a draft the live routine. The routine that was live before moves to the archive. */
export async function publishRoutine(id: string, acceptUnplaced: boolean): Promise<RoutineBoardDto> {
  return editDraft(id, async ({ board, routine, session }) => {
    if (board.entries.length === 0) throw conflict('Place at least one class before you publish');
    const clashes = findAllClashes(board);
    if (clashes.length > 0) throw clashError(clashes);
    const unplaced = countUnplaced(board);
    if (unplaced > 0 && !acceptUnplaced) {
      throw new AppError(409, 'UNPLACED_CLASSES', `${unplaced} classes are not placed yet`);
    }
    await RoutineModel.updateMany(
      { semester: routine.semester, status: 'published' },
      { status: 'archived' },
      { session },
    );
    const publishedAt = new Date();
    await RoutineModel.updateOne({ _id: id }, { status: 'published', publishedAt }, { session });
    // The caller builds its answer from this object.
    Object.assign(routine, { status: 'published', publishedAt });
  });
}

export async function archiveDraft(id: string): Promise<RoutineDto> {
  const routine = await RoutineModel.findOneAndUpdate(
    { _id: id, status: 'draft' },
    { status: 'archived', $inc: { revision: 1 } },
    { returnDocument: 'after' },
  ).lean<Routine>();
  if (!routine) {
    await requireRoutine(id);
    throw conflict('Only a draft can be archived. Publish another routine to replace the live one');
  }
  const semester = await SemesterModel.findById(routine.semester).lean<Semester>();
  return toRoutineDto(routine, semester!);
}
