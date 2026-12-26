import { findUnplaced, slotKeysFor, type BoardEntry } from '@ums/shared';
import { startsFor, type GeneratorBoard } from './precheck';

/** The numbers 0 to 6 of the weekdays. Tables have one row per teacher, cohort or room and 7 columns. */
const DAYS = 7;

export interface PlanTime {
  day: number;
  start: number;
  /** One bit per period that the class covers. */
  mask: number;
}

/** One weekly class that needs a place. Teachers, cohorts and rooms are numbers here, which keeps the search fast. */
export interface PlanClass {
  sectionId: string;
  meetingIndex: number;
  length: number;
  teacher: number;
  /** -1 for a section that is open to all cohorts. */
  cohort: number;
  /** The same number for the weekly classes of one course, which should be on different days. */
  group: number;
  /** Every time that the week and the teacher allow. */
  times: PlanTime[];
  /** Rooms with the right type and size, the smallest first. */
  rooms: number[];
}

const maskOf = (start: number, length: number) => ((1 << length) - 1) << start;

/**
 * A plan of the week that changes in place. Each teacher, cohort and room has one number per day,
 * with a bit for each busy period, so one clash check is a single `&`.
 */
export class Plan {
  readonly classes: PlanClass[];
  readonly teacherCount: number;
  readonly cohortCount: number;
  readonly groupCount: number;
  readonly days: number[];
  readonly periodCount: number;

  readonly teacherBusy: Int32Array;
  readonly cohortBusy: Int32Array;
  readonly roomBusy: Int32Array;
  readonly teacherLoad: Int32Array;
  readonly groupDays: Int32Array;

  /** Index into `times` of the class, or -1 without a place. */
  readonly timeOf: Int16Array;
  readonly roomOf: Int16Array;
  placed = 0;

  private readonly teacherLimit: number[];
  private readonly roomIds: string[];

  constructor(
    { week, sections, rooms }: GeneratorBoard,
    private readonly locked: BoardEntry[],
  ) {
    const sectionById = new Map(sections.map((section) => [section.id, section]));
    const numbers = () => {
      const known = new Map<string, number>();
      return {
        of: (key: string) => {
          if (!known.has(key)) known.set(key, known.size);
          return known.get(key)!;
        },
        known,
      };
    };
    const teachers = numbers();
    const cohorts = numbers();
    const groups = numbers();
    const limits = new Map<number, number>();
    const roomsBySize = rooms
      .map((room, index) => ({ ...room, index }))
      .sort((a, b) => a.capacity - b.capacity || a.name.localeCompare(b.name));
    this.roomIds = rooms.map((room) => room.id);
    this.days = week.workingDays;
    this.periodCount = week.periods.length;

    const numbersOf = (sectionId: string, meetingIndex: number) => {
      const { teacher, cohort } = sectionById.get(sectionId)!;
      const number = teachers.of(teacher.id);
      limits.set(number, teacher.maxPeriodsPerDay);
      return {
        teacher: number,
        cohort: cohort ? cohorts.of(cohort.id) : -1,
        group: groups.of(`${sectionId}:${meetingIndex}`),
      };
    };
    // Classes of the same kind have the same times and rooms.
    const shared = new Map<string, Pick<PlanClass, 'times' | 'rooms'>>();
    this.classes = findUnplaced({ sections, entries: locked }).map(({ sectionId, meetingIndex }) => {
      const { teacher, capacity, meetings } = sectionById.get(sectionId)!;
      const { length, roomType } = meetings[meetingIndex]!;
      const key = `${sectionId}:${meetingIndex}`;
      if (!shared.has(key)) {
        shared.set(key, {
          times: week.workingDays.flatMap((day) =>
            startsFor(week, length)
              .filter((start) => !slotKeysFor(day, start, length).some((slot) => teacher.unavailableSlots.includes(slot)))
              .map((start) => ({ day, start, mask: maskOf(start, length) })),
          ),
          rooms: roomsBySize
            .filter((room) => room.type === roomType && room.capacity >= capacity)
            .map((room) => room.index),
        });
      }
      return { sectionId, meetingIndex, length, ...numbersOf(sectionId, meetingIndex), ...shared.get(key)! };
    });

    const fixed = locked
      .filter((entry) => sectionById.get(entry.sectionId)?.meetings[entry.meetingIndex])
      .map((entry) => ({ entry, ...numbersOf(entry.sectionId, entry.meetingIndex) }));
    this.teacherCount = teachers.known.size;
    this.cohortCount = cohorts.known.size;
    this.groupCount = groups.known.size;
    this.teacherLimit = Array.from({ length: this.teacherCount }, (_, index) => limits.get(index)!);
    this.teacherBusy = new Int32Array(this.teacherCount * DAYS);
    this.teacherLoad = new Int32Array(this.teacherCount * DAYS);
    this.cohortBusy = new Int32Array(this.cohortCount * DAYS);
    this.groupDays = new Int32Array(this.groupCount * DAYS);
    this.roomBusy = new Int32Array(rooms.length * DAYS);
    this.timeOf = new Int16Array(this.classes.length).fill(-1);
    this.roomOf = new Int16Array(this.classes.length).fill(-1);

    // Locked classes fill their slots once and are never part of the search.
    for (const { entry, teacher, cohort, group } of fixed) {
      const mask = maskOf(entry.startPeriod, entry.length);
      const room = this.roomIds.indexOf(entry.roomId);
      this.teacherBusy[teacher * DAYS + entry.day]! |= mask;
      this.teacherLoad[teacher * DAYS + entry.day]! += entry.length;
      this.groupDays[group * DAYS + entry.day]! += 1;
      if (cohort >= 0) this.cohortBusy[cohort * DAYS + entry.day]! |= mask;
      if (room >= 0) this.roomBusy[room * DAYS + entry.day]! |= mask;
    }
  }

  isPlaced(index: number): boolean {
    return this.timeOf[index]! >= 0;
  }

  /** True when the teacher and the cohort are free and the daily limit allows it. */
  isTimeFree(index: number, time: PlanTime): boolean {
    const { teacher, cohort, length } = this.classes[index]!;
    const slot = teacher * DAYS + time.day;
    return (
      (this.teacherBusy[slot]! & time.mask) === 0 &&
      this.teacherLoad[slot]! + length <= this.teacherLimit[teacher]! &&
      (cohort < 0 || (this.cohortBusy[cohort * DAYS + time.day]! & time.mask) === 0)
    );
  }

  isRoomFree(room: number, time: PlanTime): boolean {
    return (this.roomBusy[room * DAYS + time.day]! & time.mask) === 0;
  }

  /** The smallest free room for a class at this time, or -1 when the class cannot be there. */
  findRoom(index: number, time: PlanTime): number {
    if (!this.isTimeFree(index, time)) return -1;
    for (const room of this.classes[index]!.rooms) if (this.isRoomFree(room, time)) return room;
    return -1;
  }

  place(index: number, timeIndex: number, room: number) {
    this.change(index, timeIndex, room, true);
    this.timeOf[index] = timeIndex;
    this.roomOf[index] = room;
    this.placed += 1;
  }

  remove(index: number) {
    this.change(index, this.timeOf[index]!, this.roomOf[index]!, false);
    this.timeOf[index] = -1;
    this.roomOf[index] = -1;
    this.placed -= 1;
  }

  private change(index: number, timeIndex: number, room: number, isAdding: boolean) {
    const { teacher, cohort, group, length, times } = this.classes[index]!;
    const { day, mask } = times[timeIndex]!;
    // A bit is set only by one class, so `^` both sets and clears it.
    this.teacherBusy[teacher * DAYS + day]! ^= mask;
    this.roomBusy[room * DAYS + day]! ^= mask;
    if (cohort >= 0) this.cohortBusy[cohort * DAYS + day]! ^= mask;
    this.teacherLoad[teacher * DAYS + day]! += isAdding ? length : -length;
    this.groupDays[group * DAYS + day]! += isAdding ? 1 : -1;
  }

  save(): SavedPlan {
    return { timeOf: this.timeOf.slice(), roomOf: this.roomOf.slice(), placed: this.placed };
  }

  clear() {
    this.classes.forEach((_, index) => this.isPlaced(index) && this.remove(index));
  }

  restore({ timeOf, roomOf }: SavedPlan) {
    this.clear();
    timeOf.forEach((time, index) => time >= 0 && this.place(index, time, roomOf[index]!));
  }

  /** The classes of a saved plan and the locked classes, in the form that the grid uses. */
  toEntries({ timeOf, roomOf }: SavedPlan): BoardEntry[] {
    const entries = [...this.locked];
    this.classes.forEach(({ sectionId, meetingIndex, length, times }, index) => {
      const time = times[timeOf[index]!];
      if (!time) return;
      entries.push({
        id: `plan-${index}`,
        sectionId,
        meetingIndex,
        roomId: this.roomIds[roomOf[index]!]!,
        day: time.day,
        startPeriod: time.start,
        length,
        isLocked: false,
      });
    });
    return entries;
  }
}

export interface SavedPlan {
  timeOf: Int16Array;
  roomOf: Int16Array;
  placed: number;
}
