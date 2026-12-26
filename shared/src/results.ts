import type { SectionName } from './attendance';
import type { ResultStatus } from './constants';
import { gradeForTotal, round2, totalMarks, type GradeBand } from './grading';
import type { MarkPart } from './types';

/** `submit` belongs to the teacher and the others to the admin. */
export const RESULT_ACTIONS = ['submit', 'approve', 'publish', 'reopen'] as const;
export type ResultAction = (typeof RESULT_ACTIONS)[number];

export const RESULT_STEPS: Record<ResultAction, { from: ResultStatus[]; to: ResultStatus }> = {
  submit: { from: ['draft'], to: 'submitted' },
  approve: { from: ['submitted'], to: 'approved' },
  publish: { from: ['approved'], to: 'published' },
  reopen: { from: ['submitted', 'approved', 'published'], to: 'draft' },
};

/** Returns what is wrong with a mark, or null when it can be saved. */
export function findScoreProblem(score: number, max: number): string | null {
  if (!Number.isFinite(score) || score < 0) return 'Enter a number from 0';
  if (score > max) return `The most is ${max}`;
  return round2(score) === score ? null : 'Use at most two decimals';
}

export interface MarksTotal {
  /** The sum of the entered marks. Null while nothing is entered. */
  total: number | null;
  /** The grade for the total so far. It counts only when every part is entered. */
  band: GradeBand | null;
  isComplete: boolean;
}

export function addMarks(scores: readonly (number | null)[]): MarksTotal {
  const entered = scores.filter((score) => score !== null);
  if (entered.length === 0) return { total: null, band: null, isComplete: false };
  const total = totalMarks(entered);
  return { total, band: gradeForTotal(total), isComplete: entered.length === scores.length };
}

export interface SectionResultDto {
  section: SectionName;
  teacher: string;
  status: ResultStatus;
  studentCount: number;
  /** `entered` counts the students who have a mark in this part. */
  parts: (MarkPart & { entered: number })[];
  /** Marks that are still empty, over all parts and students. */
  missing: number;
}

export interface MarksheetRow {
  enrollment: string;
  studentId: string;
  name: string;
  /** In the order of the parts. */
  scores: (number | null)[];
}

export interface MarksheetDto extends SectionResultDto {
  rows: MarksheetRow[];
}

export interface MarkInput {
  enrollment: string;
  part: string;
  /** Null clears the mark. */
  score: number | null;
}

export interface CourseResult {
  code: string;
  title: string;
  credits: number;
  marks: { name: string; max: number; score: number }[];
  total: number;
  grade: string;
  gradePoint: number;
}

/** Published results of one semester. */
export interface SemesterResultDto {
  semester: string;
  gpa: number | null;
  /** CGPA at the end of this semester. */
  cgpa: number | null;
  credits: number;
  courses: CourseResult[];
}
