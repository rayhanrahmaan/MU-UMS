const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Dhaka',
});

/** A date on campus, for example 26 December 2026. */
export const formatDocumentDate = (date: Date) => dayFormat.format(date);
