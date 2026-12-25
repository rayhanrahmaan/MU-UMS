import type { ClientSession, Types } from 'mongoose';
import {
  createClashChecker,
  findUnplaced,
  type BoardEntry,
  type BoardSection,
  type Problem,
  type RoutineBoardDto,
  type RoutineDto,
} from '@ums/shared';
import { notFound } from '../../utils/errors';
import { RoomModel, SemesterModel, type Course, type Semester } from '../academics/academics.models';
import { SectionModel, type Section } from '../sections/section.model';
import type { Teacher } from '../users/teacher.model';
import type { Routine } from './routine.model';
import { RoutineEntryModel, type RoutineEntry } from './routineEntry.model';

interface SectionForBoard extends Omit<Section, 'course' | 'teacher' | 'cohort'> {
  course: Pick<Course, '_id' | 'code' | 'title' | 'meetings'>;
  teacher: Teacher;
  cohort: { _id: Types.ObjectId; label: string } | null;
}

export const toRoutineDto = (routine: Routine, semester: Pick<Semester, '_id' | 'name'>): RoutineDto => ({
  id: routine._id.toString(),
  semester: { id: semester._id.toString(), label: semester.name },
  status: routine.status,
  revision: routine.revision,
  publishedAt: routine.publishedAt?.toISOString() ?? null,
  createdAt: routine.createdAt.toISOString(),
});

export const toBoardEntry = (entry: RoutineEntry): BoardEntry => ({
  id: entry._id.toString(),
  sectionId: entry.section.toString(),
  meetingIndex: entry.meetingIndex,
  roomId: entry.room.toString(),
  day: entry.day,
  startPeriod: entry.startPeriod,
  length: entry.length,
  isLocked: entry.isLocked,
});

const toBoardSection = (section: SectionForBoard): BoardSection => ({
  id: section._id.toString(),
  name: `${section.course.code} ${section.label}`,
  courseTitle: section.course.title,
  teacher: {
    id: section.teacher._id.toString(),
    name: section.teacher.name,
    unavailableSlots: section.teacher.unavailableSlots ?? [],
    maxPeriodsPerDay: section.teacher.maxPeriodsPerDay,
  },
  cohort: section.cohort && { id: section.cohort._id.toString(), label: section.cohort.label },
  capacity: section.capacity,
  meetings: section.course.meetings.map(({ kind, perWeek, length, roomType }) => ({ kind, perWeek, length, roomType })),
});

/** Everything that stays the same while classes move: the week, the sections and the rooms. */
export async function loadBoardFrame(semesterId: Types.ObjectId) {
  const [semester, sections, rooms] = await Promise.all([
    SemesterModel.findById(semesterId).lean<Semester>(),
    SectionModel.find({ semester: semesterId, isArchived: false })
      .populate('course', 'code title meetings')
      .populate('teacher')
      .populate('cohort', 'label')
      .lean<SectionForBoard[]>(),
    RoomModel.find({ isArchived: false }).sort({ name: 1 }).lean(),
  ]);
  if (!semester) throw notFound('Semester');
  return {
    semester,
    week: {
      workingDays: semester.workingDays,
      periods: semester.periods.map(({ start, end }) => ({ start, end })),
    },
    sections: sections.map(toBoardSection).sort((a, b) => a.name.localeCompare(b.name)),
    rooms: rooms.map(({ _id, name, type, capacity }) => ({ id: _id.toString(), name, type, capacity })),
  };
}
export type BoardFrame = Awaited<ReturnType<typeof loadBoardFrame>>;

export async function loadEntries(routine: Types.ObjectId, session?: ClientSession): Promise<BoardEntry[]> {
  const entries = await RoutineEntryModel.find({ routine })
    .session(session ?? null)
    .lean<RoutineEntry[]>();
  return entries.map(toBoardEntry);
}

export function toBoardDto(routine: Routine, frame: BoardFrame, entries: BoardEntry[]): RoutineBoardDto {
  const { semester, week, sections, rooms } = frame;
  return { routine: toRoutineDto(routine, semester), week, sections, rooms, entries };
}

export async function loadBoard(routine: Routine): Promise<RoutineBoardDto> {
  const [frame, entries] = await Promise.all([loadBoardFrame(routine.semester), loadEntries(routine._id)]);
  return toBoardDto(routine, frame, entries);
}

type BoardContent = Pick<RoutineBoardDto, 'week' | 'sections' | 'rooms' | 'entries'>;

/** Checks every placed class again, because teachers and rooms can change after a class was placed. */
export function findAllClashes(board: BoardContent): Problem[] {
  const checker = createClashChecker(board);
  const problems = board.entries.flatMap((entry) =>
    checker.check({ ...entry, entryId: entry.id }, entry, entry.roomId),
  );
  // Two classes that clash report each other. One message for each sentence is enough.
  return [...new Map(problems.map((problem) => [problem.message, problem])).values()];
}

export const countUnplaced = (board: BoardContent) => findUnplaced(board).length;
