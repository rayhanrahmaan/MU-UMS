import {
  createClashChecker,
  findUnplaced,
  ROOM_TYPE_LABELS,
  type BoardEntry,
  type UnplacedReason,
} from '@ums/shared';
import type { GeneratorBoard } from './precheck';

const slots = (count: number) => `${count} ${count === 1 ? 'slot' : 'slots'}`;

/** Says for each open class what blocks the slots of the week in the finished plan. */
export function explainUnplaced(board: GeneratorBoard, entries: BoardEntry[]): UnplacedReason[] {
  const { week, sections } = board;
  const checker = createClashChecker({ ...board, entries });
  const sectionById = new Map(sections.map((section) => [section.id, section]));
  return findUnplaced({ sections, entries }).map(({ sectionId, meetingIndex }) => {
    const section = sectionById.get(sectionId)!;
    const { kind, roomType } = section.meetings[meetingIndex]!;
    const blocked = { teacher: 0, cohort: 0, room: 0 };
    let free = 0;
    for (const day of week.workingDays) {
      week.periods.forEach((_, startPeriod) => {
        const { problem } = checker.checkSlot({ sectionId, meetingIndex }, { day, startPeriod });
        if (!problem) free += 1;
        else if (problem.code.startsWith('TEACHER')) blocked.teacher += 1;
        else if (problem.code === 'COHORT_BUSY') blocked.cohort += 1;
        else if (problem.code === 'NO_ROOM') blocked.room += 1;
      });
    }
    const parts = [
      blocked.cohort > 0 && `${section.cohort?.label} has another class in ${slots(blocked.cohort)}`,
      blocked.teacher > 0 && `${section.teacher.name} is busy, away or at the daily limit in ${slots(blocked.teacher)}`,
      blocked.room > 0 &&
        `no ${ROOM_TYPE_LABELS[roomType].toLowerCase()} with ${section.capacity} seats is free in ${slots(blocked.room)}`,
    ].filter((part) => part !== false);
    const text = parts.length > 0 ? `${parts.join('; ')}.` : 'It does not fit between the breaks of a day.';
    return {
      name: kind === 'lab' ? `${section.name}, lab` : section.name,
      courseTitle: section.courseTitle,
      reason: free > 0 ? 'The time was over before this class had a place. Run the generator again.' : text.charAt(0).toUpperCase() + text.slice(1),
    };
  });
}
