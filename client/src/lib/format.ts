const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const momentFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const shortDayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** A calendar date without the year, for chart labels. */
export const formatShortDay = (value: string) => shortDayFormat.format(new Date(value));

/** Formats a calendar date such as 2027-01-10 without a time zone shift. */
export const formatDay = (value: string) => dateFormat.format(new Date(value));
const weekdayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
/** A calendar date with its weekday, for example Sun, 9 May 2027. */
export const formatWeekday = (value: string) => weekdayFormat.format(new Date(value));
export const formatMoment = (value: string) => momentFormat.format(new Date(value));

const campusTime = { timeZone: 'Asia/Dhaka' } as const;
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', ...campusTime });
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', ...campusTime });
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', ...campusTime });

/** Clock time on campus, for example 10:00 AM. */
export const formatTime = (value: string) => timeFormat.format(new Date(value));
/** The parts of a date block, in campus time. */
export const dateParts = (value: string) => {
  const date = new Date(value);
  return { day: dayFormat.format(date), month: monthFormat.format(date) };
};

/** Converts an ISO time to the local value that a datetime-local input needs. */
export function toLocalInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);
