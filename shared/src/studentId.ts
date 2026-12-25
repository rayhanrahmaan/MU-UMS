import { TERMS, type Term } from './constants';
import { university } from './university';

export const STUDENT_ID_PATTERN = new RegExp(university.studentId.pattern);

export interface ParsedStudentId {
  year: number;
  term: Term;
  departmentCode: string;
  serial: number;
}

/** Reads the parts of an ID such as 232-115-001. Returns null when the format is wrong. */
export function parseStudentId(value: string): ParsedStudentId | null {
  if (!STUDENT_ID_PATTERN.test(value)) return null;
  const [intake, departmentCode, serial] = value.split('-') as [string, string, string];
  return {
    year: 2000 + Number(intake.slice(0, 2)),
    term: TERMS[Number(intake[2]) - 1]!,
    departmentCode,
    serial: Number(serial),
  };
}
