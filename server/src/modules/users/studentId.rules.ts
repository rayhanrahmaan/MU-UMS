import { parseStudentId } from '@ums/shared';
import { DepartmentModel, ProgramModel, type Cohort, type Department } from '../academics/academics.models';

export type CohortDepartments = Map<string, Department>;

/** Finds the department behind each cohort, keyed by cohort ID. */
export async function loadCohortDepartments(cohorts: Cohort[]): Promise<CohortDepartments> {
  const programs = await ProgramModel.find({ _id: { $in: cohorts.map((cohort) => cohort.program) } }).lean();
  const departments = await DepartmentModel.find({ _id: { $in: programs.map((item) => item.department) } }).lean();
  const departmentById = new Map(departments.map((item) => [item._id.toString(), item]));
  const departmentByProgram = new Map(
    programs.map((item) => [item._id.toString(), departmentById.get(item.department.toString())]),
  );

  const result: CohortDepartments = new Map();
  for (const cohort of cohorts) {
    const department = departmentByProgram.get(cohort.program.toString());
    if (department) result.set(cohort._id.toString(), department);
  }
  return result;
}

/** The department part of a student ID must match the department of the cohort. */
export function findStudentIdProblem(studentId: string, department: Department | undefined): string | null {
  const parsed = parseStudentId(studentId);
  if (!parsed) return 'This student ID has the wrong format';
  if (!department) return 'The Batch-Section has no department';
  if (!department.idCode) {
    return `${department.short} has no student ID code yet. Add it under Departments first`;
  }
  if (parsed.departmentCode !== department.idCode) {
    return `${department.short} student IDs use department code ${department.idCode}, not ${parsed.departmentCode}`;
  }
  return null;
}
