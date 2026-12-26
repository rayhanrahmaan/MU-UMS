const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Dhaka',
});

/** A date on campus, for example 26 December 2026. */
export const formatDocumentDate = (date: Date) => dayFormat.format(date);

const examFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** A calendar date such as 2027-05-09 with its weekday. */
export const formatExamDate = (date: string) => examFormat.format(new Date(date));
