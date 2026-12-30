import { parse } from 'csv-parse/sync';
import type { Types } from 'mongoose';
import type { z } from 'zod';
import { CSV_IMPORT_MAX_ROWS, type CsvImportResult, type CsvRowError } from '@ums/shared';
import { badRequest } from '../../utils/errors';
import { CohortModel, DepartmentModel } from '../academics/academics.models';
import { createAccounts, type NewAccount } from './account.service';
import { findStudentIdProblem, loadCohortDepartments } from './studentId.rules';
import { UserModel } from './user.model';
import { studentRow, teacherRow, type ImportInput } from './users.schema';

const COLUMNS = {
  student: ['studentId', 'name', 'email', 'cohort'],
  teacher: ['employeeId', 'name', 'email', 'department'],
} as const;

/** The name of a column in files and messages. Older files still use the name of the field, so both are read. */
const columnTitle = (field: string) => (field === 'cohort' ? 'Batch-Section' : field);

type AddError = (row: number, field: string, message: string) => void;
interface ValidRow<T> {
  row: number;
  data: T;
}

function readRows(csv: string, columns: readonly string[]): Record<string, string>[] {
  let records: string[][];
  try {
    records = parse(csv, { bom: true, trim: true, skip_empty_lines: true }) as string[][];
  } catch {
    throw badRequest('This file is not a valid CSV. Every row needs the same number of columns');
  }
  const [header, ...rows] = records;
  const names = (header ?? []).map((cell) => cell.toLowerCase());
  const positions = columns.map((column) => {
    const position = names.indexOf(columnTitle(column).toLowerCase());
    return position === -1 ? names.indexOf(column.toLowerCase()) : position;
  });
  const missing = columns.filter((_, index) => positions[index] === -1);
  if (missing.length > 0) throw badRequest(`The first row must name these columns: ${missing.map(columnTitle).join(', ')}`);
  if (rows.length === 0) throw badRequest('The file has no rows below the header');
  if (rows.length > CSV_IMPORT_MAX_ROWS) {
    throw badRequest(`Import at most ${CSV_IMPORT_MAX_ROWS} rows at a time. This file has ${rows.length}`);
  }
  return rows.map((cells) =>
    Object.fromEntries(columns.map((column, index) => [column, cells[positions[index]!] ?? ''])),
  );
}

function validateRows<T extends z.ZodType>(rows: Record<string, string>[], schema: T, addError: AddError) {
  const valid: ValidRow<z.output<T>>[] = [];
  rows.forEach((data, index) => {
    const row = index + 2; // Row 1 is the header.
    const result = schema.safeParse(data);
    if (result.success) valid.push({ row, data: result.data });
    else result.error.issues.forEach((issue) => addError(row, issue.path.join('.'), issue.message));
  });
  return valid;
}

async function readStudents(rows: Record<string, string>[], addError: AddError) {
  const valid = validateRows(rows, studentRow, addError);
  const cohorts = await CohortModel.find({
    label: { $in: valid.map(({ data }) => data.cohort) },
    isArchived: false,
  }).lean();
  const cohortByLabel = new Map(cohorts.map((cohort) => [cohort.label, cohort]));
  const departments = await loadCohortDepartments(cohorts);

  return valid.flatMap(({ row, data }): ValidRow<NewAccount>[] => {
    const cohort = cohortByLabel.get(data.cohort);
    if (!cohort) {
      addError(row, 'cohort', `Batch-Section ${data.cohort} does not exist`);
      return [];
    }
    const problem = findStudentIdProblem(data.studentId, departments.get(cohort._id.toString()));
    if (problem) {
      addError(row, 'studentId', problem);
      return [];
    }
    return [
      {
        row,
        data: {
          role: 'student',
          loginId: data.studentId,
          email: data.email,
          profile: { studentId: data.studentId, name: data.name, cohort: cohort._id, program: cohort.program },
        },
      },
    ];
  });
}

async function readTeachers(rows: Record<string, string>[], addError: AddError) {
  const valid = validateRows(rows, teacherRow, addError);
  const departments = await DepartmentModel.find({
    short: { $in: valid.map(({ data }) => data.department) },
    isArchived: false,
  }).lean();
  const departmentByShort = new Map(departments.map((item) => [item.short, item]));

  return valid.flatMap(({ row, data }): ValidRow<NewAccount>[] => {
    const department = departmentByShort.get(data.department);
    if (!department) {
      addError(row, 'department', `Department ${data.department} does not exist`);
      return [];
    }
    return [
      {
        row,
        data: {
          role: 'teacher',
          loginId: data.employeeId.toLowerCase(),
          email: data.email,
          profile: { employeeId: data.employeeId, name: data.name, department: department._id },
        },
      },
    ];
  });
}

/** Finds IDs and emails that repeat inside the file or already belong to an account. */
async function checkDuplicates(accounts: ValidRow<NewAccount>[], idField: string, addError: AddError) {
  const existing = await UserModel.find(
    {
      $or: [
        { loginId: { $in: accounts.map(({ data }) => data.loginId) } },
        { email: { $in: accounts.map(({ data }) => data.email) } },
      ],
    },
    'loginId email',
  ).lean();

  for (const key of ['loginId', 'email'] as const) {
    const field = key === 'loginId' ? idField : 'email';
    const taken = new Set(existing.map((user) => user[key]));
    const firstRow = new Map<string, number>();
    for (const { row, data } of accounts) {
      const value = data[key];
      if (taken.has(value)) addError(row, field, `${value} already has an account`);
      else if (firstRow.has(value)) addError(row, field, `${value} is already in row ${firstRow.get(value)}`);
      else firstRow.set(value, row);
    }
  }
}

/** Creates all accounts in the file, or none when any row has a problem. */
export async function importUsers(
  actor: Types.ObjectId,
  { kind, csv, dryRun }: ImportInput,
): Promise<CsvImportResult> {
  const columns = COLUMNS[kind];
  const rows = readRows(csv, columns);
  const errors: CsvRowError[] = [];
  const addError: AddError = (row, field, message) => errors.push({ row, field: columnTitle(field), message });

  const accounts = kind === 'student' ? await readStudents(rows, addError) : await readTeachers(rows, addError);
  await checkDuplicates(accounts, columns[0], addError);
  errors.sort((a, b) => a.row - b.row);

  const canCreate = !dryRun && errors.length === 0;
  const created = canCreate ? await createAccounts(actor, accounts.map(({ data }) => data)) : [];
  return { totalRows: rows.length, errors, created };
}
