export interface Period {
  start: string;
  end: string;
}

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number) as [number, number];
  return hours * 60 + minutes;
}

/** True when a break (a time gap) sits between a period and the next one. */
export function hasBreakAfter(periods: readonly Period[], index: number): boolean {
  const current = periods[index];
  const next = periods[index + 1];
  return Boolean(current && next && current.end !== next.start);
}

/** Names one period of the week, such as "0-1" for Sunday, second period. */
export const slotKey = (day: number, period: number) => `${day}-${period}`;

export const slotKeysFor = (day: number, startPeriod: number, length: number) =>
  Array.from({ length }, (_, offset) => slotKey(day, startPeriod + offset));

/** Returns a problem description, or null when the periods are in order and do not overlap. */
export function findPeriodProblem(periods: readonly Period[]): string | null {
  for (const [index, period] of periods.entries()) {
    if (toMinutes(period.start) >= toMinutes(period.end)) {
      return `Period ${index + 1} must end after it starts`;
    }
    const next = periods[index + 1];
    if (next && toMinutes(next.start) < toMinutes(period.end)) {
      return `Period ${index + 2} starts before period ${index + 1} ends`;
    }
  }
  return null;
}
