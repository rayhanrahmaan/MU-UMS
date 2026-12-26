import type { AttendanceWeek } from './attendance';
import type { Ref } from './types';

export interface PassCount {
  /** Students with a published grade. */
  graded: number;
  passed: number;
}

export interface CoursePassRate extends PassCount {
  code: string;
  title: string;
}

export interface CourseSeats {
  code: string;
  title: string;
  taken: number;
  seats: number;
}

/** Numbers of one semester, for all departments or for the courses of one. */
export interface AnalyticsDto {
  /** Null when no semester exists. */
  semester: Ref | null;
  sectionCount: number;
  publishedCount: number;
  results: PassCount;
  /** In the order of the grade scale. */
  grades: { grade: string; count: number }[];
  /** The lowest pass rate first. */
  courses: CoursePassRate[];
  attendance: { percent: number | null; weeks: AttendanceWeek[] };
  /** The fullest course first. */
  seats: CourseSeats[];
}

/** Rounded down, so 99.6% never looks like everybody. */
export const passRate = ({ graded, passed }: PassCount): number | null =>
  graded === 0 ? null : Math.floor((passed * 100) / graded);
