import type { CourseMeeting, Ref } from './types';
import type { WeekShape } from './routine';

export const ENROLLMENT_STATUSES = ['enrolled', 'dropped'] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export type WindowState = 'unset' | 'upcoming' | 'open' | 'closed';

export interface RegistrationWindow {
  state: WindowState;
  opensAt: string | null;
  closesAt: string | null;
}

export function windowState(opensAt: Date | null, closesAt: Date | null, now = new Date()): WindowState {
  if (!opensAt || !closesAt) return 'unset';
  if (now < opensAt) return 'upcoming';
  return now < closesAt ? 'open' : 'closed';
}

export type BlockCode =
  | 'WINDOW_CLOSED'
  | 'ALREADY_REGISTERED'
  | 'PREREQUISITE_MISSING'
  | 'SECTION_FULL'
  | 'TIME_CLASH'
  | 'EXAM_CLASH'
  | 'CREDIT_LIMIT';

/** The reason why a student cannot take a section, in words the student understands. */
export interface RegistrationBlock {
  code: BlockCode;
  message: string;
}

export interface SectionSlot {
  day: number;
  startPeriod: number;
  length: number;
  room: string;
  kind: CourseMeeting['kind'];
}

export interface RegistrationSection {
  id: string;
  label: string;
  teacher: string;
  cohort: string | null;
  isOwnCohort: boolean;
  capacity: number;
  seatsLeft: number;
  slots: SectionSlot[];
  isRegistered: boolean;
  block: RegistrationBlock | null;
}

export interface RegistrationCourse extends Ref {
  title: string;
  credits: number;
  /** The student already passed this course. The best attempt counts. */
  isRetake: boolean;
  prerequisites: { label: string; isPassed: boolean }[];
  sections: RegistrationSection[];
}

export interface RegistrationDto {
  semester: string | null;
  window: RegistrationWindow;
  /** Class times are known only while a routine is live. */
  hasTimes: boolean;
  week: WeekShape;
  credits: { used: number; max: number };
  courses: RegistrationCourse[];
}
