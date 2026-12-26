export const ATTENDANCE_STATUSES = ['present', 'late', 'absent', 'excused'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

/** `auto` marks the students who were missing when the class closed. */
export const ATTENDANCE_METHODS = ['qr', 'manual', 'auto'] as const;
export type AttendanceMethod = (typeof ATTENDANCE_METHODS)[number];

export const SESSION_STATUSES = ['open', 'closed'] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const QR_WINDOW_SECONDS = 10;
export const LATE_AFTER_MINUTES = 10;
/** A class that nobody closes is closed after this time. */
export const AUTO_CLOSE_MINUTES = 90;
export const LOW_ATTENDANCE_PERCENT = 75;

export type AttendanceCounts = Record<AttendanceStatus, number>;
export const emptyCounts = (): AttendanceCounts => ({ present: 0, late: 0, absent: 0, excused: 0 });

/**
 * Late counts as attended and an excused class does not count at all.
 * The result is rounded down, so 74.9 never looks like the required 75.
 */
export function attendancePercent({ present, late, absent }: AttendanceCounts): number | null {
  const counted = present + late + absent;
  return counted === 0 ? null : Math.floor(((present + late) * 100) / counted);
}

export const isLowAttendance = (percent: number | null) => percent !== null && percent < LOW_ATTENDANCE_PERCENT;

/** A section with the names that people know. */
export interface SectionName {
  id: string;
  /** For example "CSE-311 A". */
  name: string;
  courseTitle: string;
  cohort: string | null;
}

export interface AttendanceSessionDto {
  id: string;
  section: SectionName;
  /** Calendar date on campus, such as 2027-01-10. */
  date: string;
  startPeriod: number;
  /** Clock times of the period, for example 09:00 and 10:15. */
  start: string;
  end: string;
  status: SessionStatus;
  /** True when the class is not in the routine. */
  isExtra: boolean;
  openedAt: string;
  lateFrom: string;
  autoCloseAt: string;
  counts: AttendanceCounts;
  /** Students who are registered in the section. */
  studentCount: number;
}

export interface RosterEntry {
  /** ID of the student record. */
  student: string;
  studentId: string;
  name: string;
  /** Null while the student is not marked. */
  status: AttendanceStatus | null;
  method: AttendanceMethod | null;
  markedAt: string | null;
}

export interface AttendanceSessionDetailDto extends AttendanceSessionDto {
  roster: RosterEntry[];
}

export interface ScanResultDto {
  status: AttendanceStatus;
  section: string;
  courseTitle: string;
  markedAt: string;
  /** True when the student was marked before this scan. */
  wasMarked: boolean;
}

/** One week of classes, from Sunday. */
export interface AttendanceWeek {
  start: string;
  percent: number;
}

export interface SectionAttendance {
  section: SectionName;
  studentCount: number;
  /** Closed classes. */
  classCount: number;
  /** Null while no class is closed. */
  percent: number | null;
  lastPercent: number | null;
}

/** The own sections for a teacher, all sections of the active semester for an admin. */
export interface AttendanceOverviewDto {
  weeks: AttendanceWeek[];
  sections: SectionAttendance[];
}

export interface StudentAttendanceRow {
  student: string;
  studentId: string;
  name: string;
  counts: AttendanceCounts;
  percent: number | null;
}

export interface SectionReportDto extends SectionAttendance {
  weeks: AttendanceWeek[];
  students: StudentAttendanceRow[];
}

export interface CourseAttendance {
  section: SectionName;
  teacher: string;
  counts: AttendanceCounts;
  percent: number | null;
  /** Newest first. */
  classes: {
    id: string;
    date: string;
    startPeriod: number;
    start: string;
    end: string;
    isExtra: boolean;
    status: AttendanceStatus;
  }[];
}
