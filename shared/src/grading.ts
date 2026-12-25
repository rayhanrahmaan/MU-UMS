import { university } from './university';

export interface GradeBand {
  min: number;
  grade: string;
  point: number;
}

export const GRADE_SCALE: readonly GradeBand[] = university.gradeScale;
export const MAX_GRADE_POINT = GRADE_SCALE[0]!.point;

/** Rounds half up to two decimals without binary floating point surprises. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100 + 1e-7) / 100;
}

/** Adds the marks of one course. The result has at most two decimals. */
export function totalMarks(marks: readonly number[]): number {
  return round2(marks.reduce((sum, mark) => sum + mark, 0));
}

/** Finds the grade for a total out of 100. Totals are never rounded up to the next grade. */
export function gradeForTotal(total: number): GradeBand {
  if (!Number.isFinite(total) || total < 0 || total > 100) {
    throw new RangeError('Total marks must be between 0 and 100');
  }
  return GRADE_SCALE.find((band) => total >= band.min)!;
}

export function pointForGrade(grade: string): number {
  const band = GRADE_SCALE.find((item) => item.grade === grade);
  if (!band) throw new RangeError(`Unknown grade: ${grade}`);
  return band.point;
}

export interface GradedCredit {
  credits: number;
  gradePoint: number;
}

export interface CourseAttempt extends GradedCredit {
  courseId: string;
}

/** Credit-weighted average, not rounded. An F counts as 0 and its credits still count. */
export function rawAverage(items: readonly GradedCredit[]): number | null {
  let points = 0;
  let credits = 0;
  for (const item of items) {
    points += item.credits * item.gradePoint;
    credits += item.credits;
  }
  return credits > 0 ? points / credits : null;
}

/** Keeps the best attempt of every course, so a retake replaces a lower grade. */
export function bestAttempts<T extends CourseAttempt>(attempts: readonly T[]): T[] {
  const best = new Map<string, T>();
  for (const attempt of attempts) {
    const current = best.get(attempt.courseId);
    if (!current || attempt.gradePoint > current.gradePoint) best.set(attempt.courseId, attempt);
  }
  return [...best.values()];
}

/** GPA of one semester. Rounded once, here. */
export function calculateGpa(items: readonly GradedCredit[]): number | null {
  const average = rawAverage(items);
  return average === null ? null : round2(average);
}

/** CGPA over all semesters, using the best attempt per course. Rounded once, here. */
export function calculateCgpa(attempts: readonly CourseAttempt[]): number | null {
  return calculateGpa(bestAttempts(attempts));
}

/** Credits of courses that were passed at least once. */
export function earnedCredits(attempts: readonly CourseAttempt[]): number {
  return bestAttempts(attempts)
    .filter((attempt) => attempt.gradePoint > 0)
    .reduce((sum, attempt) => sum + attempt.credits, 0);
}
