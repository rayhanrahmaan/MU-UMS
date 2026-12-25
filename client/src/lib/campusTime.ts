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
