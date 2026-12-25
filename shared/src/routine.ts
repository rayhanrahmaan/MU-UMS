import { ROOM_TYPE_LABELS, WEEKDAYS, type RoutineStatus } from './constants';
import { hasBreakAfter, slotKeysFor, type Period } from './periods';
import type { CourseMeeting, Ref, RoomDto } from './types';

// The clash rules live here so that the grid can show them while a class is dragged,
// and the server can enforce exactly the same rules when it is dropped.

export interface WeekShape {
  workingDays: number[];
  periods: Period[];
}

export interface BoardTeacher {
  id: string;
  name: string;
  unavailableSlots: string[];
  maxPeriodsPerDay: number;
}

export interface BoardSection {
  id: string;
  /** Course code and label, for example "CSE-311 A". */
  name: string;
  courseTitle: string;
  teacher: BoardTeacher;
  cohort: Ref | null;
  capacity: number;
  meetings: CourseMeeting[];
}

export type BoardRoom = Omit<RoomDto, 'isArchived'>;

export interface BoardEntry {
  id: string;
  sectionId: string;
  meetingIndex: number;
  roomId: string;
  day: number;
  startPeriod: number;
  length: number;
  isLocked: boolean;
}

export interface RoutineDto {
  id: string;
  semester: Ref;
  status: RoutineStatus;
  revision: number;
  publishedAt: string | null;
  createdAt: string;
}

export interface RoutineBoardDto {
  routine: RoutineDto;
  week: WeekShape;
  sections: BoardSection[];
  rooms: BoardRoom[];
  entries: BoardEntry[];
}

export interface Problem {
  code: string;
  /** Fits inside a slot of the grid. */
  short: string;
  /** Explains the reason in a full sentence. */
  message: string;
}

/** A class that still needs a place in the week. */
export interface UnplacedClass {
  key: string;
  sectionId: string;
  meetingIndex: number;
}

export interface Position {
  day: number;
  startPeriod: number;
}

/** What is being placed. `entryId` is set when it already has a place, which is then ignored. */
export interface MovingClass {
  sectionId: string;
  meetingIndex: number;
  entryId?: string;
}

export interface SlotCheck {
  /** The room to use. Null when the slot is blocked. */
  roomId: string | null;
  problem: Problem | null;
}

type Board = Pick<RoutineBoardDto, 'week' | 'sections' | 'rooms' | 'entries'>;

export function describeTime({ periods }: WeekShape, day: number, startPeriod: number, length = 1): string {
  const start = periods[startPeriod]?.start ?? '';
  const end = periods[startPeriod + length - 1]?.end ?? '';
  return `${WEEKDAYS[day]}, ${start} to ${end}`;
}

/** Lists every weekly class that has no place yet. */
export function findUnplaced({ sections, entries }: Pick<Board, 'sections' | 'entries'>): UnplacedClass[] {
  const placed = new Map<string, number>();
  for (const { sectionId, meetingIndex } of entries) {
    const key = `${sectionId}:${meetingIndex}`;
    placed.set(key, (placed.get(key) ?? 0) + 1);
  }
  return sections.flatMap((section) =>
    section.meetings.flatMap((meeting, meetingIndex) => {
      const open = meeting.perWeek - (placed.get(`${section.id}:${meetingIndex}`) ?? 0);
      return Array.from({ length: Math.max(0, open) }, (_, number) => ({
        key: `${section.id}:${meetingIndex}:${number}`,
        sectionId: section.id,
        meetingIndex,
      }));
    }),
  );
}

export function createClashChecker({ week, sections, rooms, entries }: Board) {
  const sectionById = new Map(sections.map((section) => [section.id, section]));
  const roomById = new Map(rooms.map((room) => [room.id, room]));
  // Small rooms first, so that large rooms stay free for large sections.
  const roomsBySize = [...rooms].sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name));

  // Entries by slot, so that one check only looks at classes in the same periods.
  const entriesBySlot = new Map<string, BoardEntry[]>();
  for (const entry of entries) {
    for (const key of slotKeysFor(entry.day, entry.startPeriod, entry.length)) {
      const list = entriesBySlot.get(key);
      if (list) list.push(entry);
      else entriesBySlot.set(key, [entry]);
    }
  }

  const entriesAt = ({ day, startPeriod }: Position, length: number, ignored: readonly string[]) => {
    const found = slotKeysFor(day, startPeriod, length).flatMap((key) => entriesBySlot.get(key) ?? []);
    return [...new Set(found)].filter((entry) => !ignored.includes(entry.id));
  };

  function read({ sectionId, meetingIndex }: MovingClass) {
    const section = sectionById.get(sectionId);
    const meeting = section?.meetings[meetingIndex];
    return section && meeting ? { section, meeting } : null;
  }

  /** Every reason that has nothing to do with the room. */
  function timeProblems(moving: MovingClass, position: Position, ignored: readonly string[]): Problem[] {
    const found = read(moving);
    if (!found) return [{ code: 'NO_CLASS', short: 'Not offered', message: 'This class is not part of the semester' }];
    const { section, meeting } = found;
    const { teacher, cohort } = section;
    const { day, startPeriod } = position;
    const { length } = meeting;
    const last = startPeriod + length - 1;

    if (!week.workingDays.includes(day)) {
      return [{ code: 'DAY', short: 'No classes', message: `${WEEKDAYS[day]} is not a working day` }];
    }
    if (last >= week.periods.length) {
      return [
        { code: 'DAY_END', short: 'Day ends', message: `This class needs ${length} periods, but the day ends before that` },
      ];
    }
    for (let period = startPeriod; period < last; period += 1) {
      if (hasBreakAfter(week.periods, period)) {
        return [
          { code: 'BREAK', short: 'Crosses break', message: `This class needs ${length} periods and cannot cross the break` },
        ];
      }
    }

    const problems: Problem[] = [];
    const time = describeTime(week, day, startPeriod, length);
    const others = entriesAt(position, length, ignored);
    const nameOf = (entry: BoardEntry) => sectionById.get(entry.sectionId)?.name ?? 'another class';

    const cohortEntry = cohort && others.find((entry) => sectionById.get(entry.sectionId)?.cohort?.id === cohort.id);
    if (cohort && cohortEntry) {
      problems.push({
        code: 'COHORT_BUSY',
        short: `Has ${nameOf(cohortEntry)}`,
        message: `${cohort.label} already has ${nameOf(cohortEntry)} on ${time}`,
      });
    }
    const teacherEntry = others.find((entry) => sectionById.get(entry.sectionId)?.teacher.id === teacher.id);
    if (teacherEntry) {
      problems.push({
        code: 'TEACHER_BUSY',
        short: 'Teacher busy',
        message: `${teacher.name} already teaches ${nameOf(teacherEntry)} on ${time}`,
      });
    }
    if (slotKeysFor(day, startPeriod, length).some((key) => teacher.unavailableSlots.includes(key))) {
      problems.push({
        code: 'TEACHER_AWAY',
        short: 'Teacher away',
        message: `${teacher.name} is not available on ${time}`,
      });
    }
    const load = entries
      .filter(
        (entry) =>
          entry.day === day &&
          !ignored.includes(entry.id) &&
          sectionById.get(entry.sectionId)?.teacher.id === teacher.id,
      )
      .reduce((sum, entry) => sum + entry.length, 0);
    if (load + length > teacher.maxPeriodsPerDay) {
      problems.push({
        code: 'TEACHER_LIMIT',
        short: 'Daily limit',
        message: `${teacher.name} would teach ${load + length} periods on ${WEEKDAYS[day]}. The limit is ${teacher.maxPeriodsPerDay}`,
      });
    }
    return problems;
  }

  function roomProblems(
    roomId: string,
    moving: MovingClass,
    position: Position,
    ignored: readonly string[],
  ): Problem[] {
    const found = read(moving);
    const room = roomById.get(roomId);
    if (!found || !room) return [{ code: 'NO_ROOM', short: 'No room', message: 'This room is not in use' }];
    const { section, meeting } = found;
    const problems: Problem[] = [];
    if (room.type !== meeting.roomType) {
      problems.push({
        code: 'ROOM_TYPE',
        short: 'Wrong room type',
        message: `${section.name} needs a ${ROOM_TYPE_LABELS[meeting.roomType].toLowerCase()}, but ${room.name} is a ${ROOM_TYPE_LABELS[room.type].toLowerCase()}`,
      });
    }
    if (room.capacity < section.capacity) {
      problems.push({
        code: 'ROOM_SIZE',
        short: 'Room too small',
        message: `${room.name} has ${room.capacity} seats, but ${section.name} needs ${section.capacity}`,
      });
    }
    const taken = entriesAt(position, meeting.length, ignored).find((entry) => entry.roomId === roomId);
    if (taken) {
      problems.push({
        code: 'ROOM_BUSY',
        short: `${room.name} busy`,
        message: `${room.name} is used by ${sectionById.get(taken.sectionId)?.name ?? 'another class'} on ${describeTime(week, position.day, position.startPeriod, meeting.length)}`,
      });
    }
    return problems;
  }

  const ignoredFor = (moving: MovingClass, extra: readonly string[]) =>
    moving.entryId ? [moving.entryId, ...extra] : extra;

  /** All problems of one exact placement. */
  function check(moving: MovingClass, position: Position, roomId: string, ignore: readonly string[] = []): Problem[] {
    const ignored = ignoredFor(moving, ignore);
    const time = timeProblems(moving, position, ignored);
    return [...time, ...roomProblems(roomId, moving, position, ignored)];
  }

  /**
   * Checks a slot and picks a room. `preferredRoomId` is used when it is possible.
   * With `onlyRoomId` no other room is tried.
   */
  function checkSlot(
    moving: MovingClass,
    position: Position,
    options: { preferredRoomId?: string; onlyRoomId?: string; ignore?: readonly string[] } = {},
  ): SlotCheck {
    const { preferredRoomId, onlyRoomId, ignore = [] } = options;
    const ignored = ignoredFor(moving, ignore);
    const [timeProblem] = timeProblems(moving, position, ignored);
    if (timeProblem) return { roomId: null, problem: timeProblem };

    if (onlyRoomId) {
      const [problem] = roomProblems(onlyRoomId, moving, position, ignored);
      return problem ? { roomId: null, problem } : { roomId: onlyRoomId, problem: null };
    }
    const isFree = (roomId: string) => roomProblems(roomId, moving, position, ignored).length === 0;
    if (preferredRoomId && isFree(preferredRoomId)) return { roomId: preferredRoomId, problem: null };
    const room = roomsBySize.find((item) => isFree(item.id));
    if (room) return { roomId: room.id, problem: null };

    const { section, meeting } = read(moving)!;
    const kind = ROOM_TYPE_LABELS[meeting.roomType].toLowerCase();
    return {
      roomId: null,
      problem: {
        code: 'NO_ROOM',
        short: `No free ${kind}`,
        message: `No ${kind} with ${section.capacity} seats is free on ${describeTime(week, position.day, position.startPeriod, meeting.length)}`,
      },
    };
  }

  /** Checks if two classes can change places. Each keeps its room when that is possible. */
  function checkSwap(first: BoardEntry, second: BoardEntry) {
    const blocked = (short: string, message: string) => ({
      problem: { code: 'SWAP', short, message },
      firstRoomId: null,
      secondRoomId: null,
    });
    if (first.isLocked || second.isLocked) return blocked('Locked', 'A locked class cannot move. Unlock it first');
    const isSameStart = first.day === second.day && first.startPeriod === second.startPeriod;
    if (first.id === second.id || isSameStart) return blocked('Same time', 'Both classes are at the same time');

    const ignore = [first.id, second.id];
    const toFirst = checkSlot({ ...second, entryId: second.id }, first, { preferredRoomId: second.roomId, ignore });
    if (toFirst.problem) return { problem: toFirst.problem, firstRoomId: null, secondRoomId: null };
    const toSecond = checkSlot({ ...first, entryId: first.id }, second, { preferredRoomId: first.roomId, ignore });
    if (toSecond.problem) return { problem: toSecond.problem, firstRoomId: null, secondRoomId: null };

    // The two were checked one by one, so also check them against each other. This matters when
    // their lengths differ and the new places overlap.
    const moved = entries.map((entry): BoardEntry => {
      if (entry.id === first.id) {
        return { ...entry, day: second.day, startPeriod: second.startPeriod, roomId: toSecond.roomId! };
      }
      if (entry.id === second.id) {
        return { ...entry, day: first.day, startPeriod: first.startPeriod, roomId: toFirst.roomId! };
      }
      return entry;
    });
    const after = createClashChecker({ week, sections, rooms, entries: moved });
    const [problem] = moved
      .filter((entry) => ignore.includes(entry.id))
      .flatMap((entry) => after.check({ ...entry, entryId: entry.id }, entry, entry.roomId));
    return problem
      ? { problem, firstRoomId: null, secondRoomId: null }
      : { problem: null, firstRoomId: toSecond.roomId, secondRoomId: toFirst.roomId };
  }

  return { check, checkSlot, checkSwap };
}

export type ClashChecker = ReturnType<typeof createClashChecker>;

/** What the admin needs to know before a draft goes live. */
export interface PublishCheckDto {
  clashes: string[];
  unplaced: number;
  /** Registered students who would have two classes at the same time. */
  studentsWithClash: number;
}

/** One weekly class as a student or a teacher sees it. */
export interface WeeklyClass extends Position {
  id: string;
  sectionId: string;
  name: string;
  courseTitle: string;
  kind: CourseMeeting['kind'];
  teacher: string;
  cohort: string | null;
  room: string;
  length: number;
}

export interface PersonalRoutineDto {
  semester: { name: string; startDate: string; endDate: string } | null;
  isPublished: boolean;
  /** `cohort` means that the student has not registered yet and sees the plan of the cohort. */
  source: 'teacher' | 'registered' | 'cohort';
  week: WeekShape;
  classes: WeeklyClass[];
}
