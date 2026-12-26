import { calculateCgpa, GRADE_SCALE, MAX_GRADE_POINT, round2, type CourseAttempt, type GradeBand } from './grading';
import type { MarkPart } from './types';

/** A published result. */
export interface PlannerAttempt extends CourseAttempt {
  grade: string;
}

/** A course of this semester that has no published result yet. */
export interface PlannerCourse {
  courseId: string;
  code: string;
  title: string;
  credits: number;
  /** Names and maximum marks only. Marks that are entered but not published are never sent. */
  parts: MarkPart[];
}

export interface PlannerDto {
  semester: string | null;
  /** The official CGPA, from published results. */
  cgpa: number | null;
  attempts: PlannerAttempt[];
  courses: PlannerCourse[];
}

/** Planned grade points by course ID. A course without an entry is not planned. */
export type Plan = Record<string, number>;

/** CGPA with the planned grades. With an empty plan it is the official CGPA, because the same function counts both. */
export function projectCgpa({ attempts, courses }: Pick<PlannerDto, 'attempts' | 'courses'>, plan: Plan): number | null {
  const planned = courses.flatMap(({ courseId, credits }) => {
    const gradePoint = plan[courseId];
    return gradePoint === undefined ? [] : [{ courseId, credits, gradePoint }];
  });
  return calculateCgpa([...attempts, ...planned]);
}

const planAll = (courses: PlannerCourse[], gradePoint: number): Plan =>
  Object.fromEntries(courses.map((course) => [course.courseId, gradePoint]));

export type TargetAnswer =
  | { isReachable: true; average: number }
  /** `highest` is null when there is nothing to count at all. */
  | { isReachable: false; highest: number | null };

/**
 * The lowest average grade point in the courses of this semester that reaches the target.
 * It tries each value with two decimals, so the best attempt rule for retakes is always included.
 */
export function averageNeeded(data: Pick<PlannerDto, 'attempts' | 'courses'>, target: number): TargetAnswer {
  const reached = (hundredths: number) => (projectCgpa(data, planAll(data.courses, hundredths / 100)) ?? 0) >= target;
  let high = Math.round(MAX_GRADE_POINT * 100);
  if (!reached(high)) return { isReachable: false, highest: projectCgpa(data, planAll(data.courses, MAX_GRADE_POINT)) };
  // A higher average never lowers the CGPA, so halving the range finds the first value that works.
  let low = 0;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (reached(middle)) high = middle;
    else low = middle + 1;
  }
  return { isReachable: true, average: low / 100 };
}

/** The first grade whose points are not below an average. */
export const gradeForAverage = (average: number): GradeBand =>
  [...GRADE_SCALE].reverse().find((band) => band.point >= average) ?? GRADE_SCALE[0]!;

export interface NeededMarks {
  band: GradeBand;
  /** Marks needed in the final. 0 when the other marks are enough, null when the grade is out of reach. */
  needed: number | null;
}

/** For each grade, the marks needed in one part when the other parts add up to `earned`. */
export function marksNeeded(earned: number, max: number): NeededMarks[] {
  return GRADE_SCALE.map((band) => {
    const needed = Math.max(0, round2(band.min - earned));
    return { band, needed: needed > max ? null : needed };
  });
}
