import {
  findUnplaced,
  hasBreakAfter,
  ROOM_TYPE_LABELS,
  slotKeysFor,
  type BoardEntry,
  type BoardSection,
  type GeneratorProblem,
  type RoomType,
  type WeekShape,
} from '@ums/shared';
import { findAllClashes, type BoardFrame } from '../routine/board.service';

export type GeneratorBoard = Pick<BoardFrame, 'week' | 'sections' | 'rooms'>;

/** Lengths of the parts of a day that no break interrupts. */
function blocksOf({ periods }: WeekShape): number[] {
  const blocks: number[] = [];
  let length = 0;
  periods.forEach((_, index) => {
    length += 1;
    if (hasBreakAfter(periods, index) || index === periods.length - 1) {
      blocks.push(length);
      length = 0;
    }
  });
  return blocks;
}

/** First periods from which a class of this length does not cross a break or the end of the day. */
export function startsFor(week: WeekShape, length: number): number[] {
  return week.periods
    .map((_, start) => start)
    .filter(
      (start) =>
        start + length <= week.periods.length &&
        !Array.from({ length: length - 1 }, (_, offset) => start + offset).some((period) =>
          hasBreakAfter(week.periods, period),
        ),
    );
}

const times = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Problems of one kind of class: no room, no time, or a teacher who is never free long enough. */
function checkClass(section: BoardSection, meetingIndex: number, { week, rooms }: GeneratorBoard): string | null {
  const { teacher, capacity, name } = section;
  const { length, roomType } = section.meetings[meetingIndex]!;
  const kind = ROOM_TYPE_LABELS[roomType].toLowerCase();
  const sizes = rooms.filter((room) => room.type === roomType).map((room) => room.capacity);
  if (sizes.length === 0) return `${name} needs a ${kind}, but no ${kind} is in use. Add one under Academic setup.`;
  if (Math.max(...sizes) < capacity) {
    return `${name} needs a ${kind} with ${capacity} seats. The largest one has ${Math.max(...sizes)}.`;
  }
  const starts = startsFor(week, length);
  if (starts.length === 0) {
    return `${name} needs ${length} periods in a row, but the longest part of a day without a break has ${Math.max(...blocksOf(week))}.`;
  }
  if (length > teacher.maxPeriodsPerDay) {
    return `${name} takes ${times(length, 'period')}, but ${teacher.name} may teach only ${teacher.maxPeriodsPerDay} a day.`;
  }
  const isFree = week.workingDays.some((day) =>
    starts.some((start) => !slotKeysFor(day, start, length).some((key) => teacher.unavailableSlots.includes(key))),
  );
  if (isFree) return null;
  return `${teacher.name} is never available for ${times(length, 'period')} in a row, which ${name} needs.`;
}

function addTo<Key>(map: Map<Key, number>, key: Key, value: number) {
  map.set(key, (map.get(key) ?? 0) + value);
}

/** Counts the periods that a week needs and the periods that it has. */
function checkTotals({ week, sections, rooms }: GeneratorBoard): string[] {
  const messages: string[] = [];
  const slotsPerWeek = week.workingDays.length * week.periods.length;
  const teacherNeed = new Map<string, number>();
  const cohortNeed = new Map<string, number>();
  const byRoomType = new Map<RoomType, { capacity: number; length: number; periods: number }[]>();
  for (const { teacher, cohort, capacity, meetings } of sections) {
    for (const { perWeek, length, roomType } of meetings) {
      const periods = perWeek * length;
      addTo(teacherNeed, teacher.id, periods);
      if (cohort) addTo(cohortNeed, cohort.label, periods);
      byRoomType.set(roomType, [...(byRoomType.get(roomType) ?? []), { capacity, length, periods }]);
    }
  }

  for (const teacher of new Map(sections.map((section) => [section.teacher.id, section.teacher])).values()) {
    const free = week.workingDays.reduce((sum, day) => {
      const open = week.periods.filter((_, period) => !teacher.unavailableSlots.includes(`${day}-${period}`)).length;
      return sum + Math.min(open, teacher.maxPeriodsPerDay);
    }, 0);
    const need = teacherNeed.get(teacher.id) ?? 0;
    if (need > free) {
      messages.push(
        `${teacher.name} has ${need} periods to teach, but can teach at most ${free} in a week. Give a section to another teacher.`,
      );
    }
  }
  for (const [label, need] of cohortNeed) {
    if (need > slotsPerWeek) {
      messages.push(`${label} has ${need} periods of classes, but a week has only ${slotsPerWeek} periods.`);
    }
  }
  for (const [type, needs] of byRoomType) {
    // Large sections fit only in large rooms, so each size is checked with the rooms that are big enough.
    for (const size of new Set(needs.map((need) => need.capacity))) {
      const large = needs.filter((need) => need.capacity >= size);
      const count = rooms.filter((room) => room.type === type && room.capacity >= size).length;
      if (count === 0) continue;
      const lengths = new Set(large.map((need) => need.length));
      // Classes of two periods cannot use the third period of a three period morning.
      const perDay =
        lengths.size === 1
          ? blocksOf(week).reduce((sum, block) => sum + block - (block % [...lengths][0]!), 0)
          : week.periods.length;
      const free = count * week.workingDays.length * perDay;
      const need = large.reduce((sum, item) => sum + item.periods, 0);
      if (need > free) {
        messages.push(
          `Classes with ${size} or more seats need ${need} periods in a ${ROOM_TYPE_LABELS[type].toLowerCase()}, but these rooms have only ${free} usable periods in a week.`,
        );
        break;
      }
    }
  }
  return messages;
}

/** Runs before the solver, so an impossible plan gets a clear reason and not a long search. */
export function findProblems(board: GeneratorBoard, locked: BoardEntry[]): GeneratorProblem[] {
  const blocking = (message: string): GeneratorProblem => ({ message, isBlocking: true });
  if (board.sections.length === 0) return [blocking('This semester has no sections. Add them on the Sections page.')];
  const open = findUnplaced({ sections: board.sections, entries: locked });
  if (open.length === 0) return [blocking('Every class is locked, so there is nothing to plan.')];

  const clashes = findAllClashes({ ...board, entries: locked }).map(({ message }) =>
    blocking(`A locked class cannot stay: ${message}. Unlock it or fix the reason.`),
  );
  const kinds = new Map(open.map((item) => [`${item.sectionId}:${item.meetingIndex}`, item]));
  const sectionById = new Map(board.sections.map((section) => [section.id, section]));
  const messages = [...kinds.values()].flatMap(
    ({ sectionId, meetingIndex }) => checkClass(sectionById.get(sectionId)!, meetingIndex, board) ?? [],
  );
  return [
    ...clashes,
    ...[...new Set([...messages, ...checkTotals(board)])].map((message) => ({ message, isBlocking: false })),
  ];
}
