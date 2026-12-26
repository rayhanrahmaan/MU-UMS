/** Bangladesh is six hours ahead of UTC all year. */
export const CAMPUS_OFFSET_MS = 6 * 3_600_000;

/** The date, weekday and minute on campus, whatever the time zone of the device is. */
export function campusNow(now = Date.now()) {
  const local = new Date(now + CAMPUS_OFFSET_MS);
  return {
    date: local.toISOString().slice(0, 10),
    day: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

/** Moves a calendar date such as 2027-01-10 by a number of days. */
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/** The Sunday that starts the week of a calendar date. */
export const weekStart = (date: string) => addDays(date, -new Date(date).getUTCDay());
