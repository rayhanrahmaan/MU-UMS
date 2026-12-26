import { toMinutes, type PersonalRoutineDto, type WeeklyClass } from '@ums/shared';

const DAY_MS = 86_400_000;
/** Bangladesh is six hours ahead of UTC all year. */
const CAMPUS_OFFSET_MS = 6 * 3_600_000;

/** The date, weekday and minute on campus, whatever the time zone of the device is. */
export function campusNow(now = Date.now()) {
  const local = new Date(now + CAMPUS_OFFSET_MS);
  return {
    date: local.toISOString().slice(0, 10),
    day: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

export interface UpcomingClass {
  item: WeeklyClass;
  date: string;
  isToday: boolean;
  isRunning: boolean;
}

/** The class that is running now, or the next one inside the semester. */
export function findNextClass({ semester, week, classes }: PersonalRoutineDto): UpcomingClass | null {
  if (!semester || classes.length === 0) return null;
  const now = campusNow();
  const firstDate = now.date > semester.startDate ? now.date : semester.startDate;

  for (let offset = 0; offset < 7; offset += 1) {
    const date = addDays(firstDate, offset);
    if (date > semester.endDate) return null;
    const isToday = date === now.date;
    const day = new Date(date).getUTCDay();
    const item = classes
      .filter((entry) => entry.day === day)
      .sort((a, b) => a.startPeriod - b.startPeriod)
      .find((entry) => !isToday || toMinutes(week.periods[entry.startPeriod + entry.length - 1]!.end) > now.minutes);
    if (item) {
      const isRunning = isToday && toMinutes(week.periods[item.startPeriod]!.start) <= now.minutes;
      return { item, date, isToday, isRunning };
    }
  }
  return null;
}

/** Time left until a class starts, for example "2 h 15 min". */
export function timeUntil({ date, item }: UpcomingClass, periods: readonly { start: string }[], now = Date.now()): string {
  const start = Date.parse(date) - CAMPUS_OFFSET_MS + toMinutes(periods[item.startPeriod]!.start) * 60_000;
  const minutes = Math.max(0, Math.ceil((start - now) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days} ${days === 1 ? 'day' : 'days'}${hours > 0 ? ` ${hours} h` : ''}`;
  if (hours > 0) return `${hours} h ${minutes % 60} min`;
  return `${minutes} min`;
}

export interface SemesterProgress {
  /** Days since the first day, from 0 to `totalDays`. */
  passedDays: number;
  totalDays: number;
  text: string;
}

export function semesterProgress({ startDate, endDate }: { startDate: string; endDate: string }): SemesterProgress {
  const today = campusNow().date;
  const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
  const totalDays = daysBetween(startDate, endDate) + 1;
  if (today < startDate) {
    const left = daysBetween(today, startDate);
    return { passedDays: 0, totalDays, text: `Starts in ${left} ${left === 1 ? 'day' : 'days'}` };
  }
  if (today > endDate) return { passedDays: totalDays, totalDays, text: 'The semester has ended' };
  const passedDays = daysBetween(startDate, today) + 1;
  return {
    passedDays,
    totalDays,
    text: `Week ${Math.ceil(passedDays / 7)} of ${Math.ceil(totalDays / 7)}`,
  };
}
