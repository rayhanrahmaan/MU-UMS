import { addDays } from './campusTime';
import { toMinutes } from './periods';
import type { SectionName } from './attendance';

/** Exams can be this many days after the last day of the semester. */
export const EXAM_DAYS_AFTER_SEMESTER = 90;

/** One exam, in campus time. */
export interface ExamTime {
  /** Calendar date such as 2027-05-09. */
  date: string;
  start: string;
  end: string;
}

/** Two exams that only touch, such as 10:00-12:00 and 12:00-14:00, do not overlap. */
export const examsOverlap = (a: ExamTime, b: ExamTime) =>
  a.date === b.date && toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);

/** First and last date on which an exam of a semester can take place. */
export const examDates = (startDate: string, endDate: string) => ({
  from: startDate.slice(0, 10),
  to: addDays(endDate.slice(0, 10), EXAM_DAYS_AFTER_SEMESTER),
});

export interface ExamSectionDto {
  section: SectionName;
  capacity: number;
  /** Registered students who have another exam at the same time. */
  clashCount: number;
  exam: (ExamTime & { room: { id: string; label: string } }) | null;
}

export interface ExamScheduleDto {
  /** Null when no semester is active. */
  semester: { name: string; from: string; to: string } | null;
  rooms: { id: string; label: string; capacity: number }[];
  sections: ExamSectionDto[];
}

export const DUES_STATES = ['cleared', 'due'] as const;
export type DuesState = (typeof DUES_STATES)[number];

export interface DuesStudentDto {
  id: string;
  studentId: string;
  name: string;
  cohort: string;
  duesCleared: boolean;
}

/** `ready` is the only state in which the PDF opens. */
export type AdmitCardState = 'ready' | 'dues' | 'no_semester' | 'no_courses' | 'no_exams';

export interface AdmitCardCourse {
  /** Course and section, such as "CSE-311 A". */
  name: string;
  title: string;
  exam: (ExamTime & { room: string }) | null;
}

export interface AdmitCardDto {
  state: AdmitCardState;
  semester: string | null;
  duesCleared: boolean;
  /** Empty while the card is locked. Sorted by exam time, courses without an exam last. */
  courses: AdmitCardCourse[];
}
