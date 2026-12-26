import type { UserDto } from '@ums/shared';
import { university } from '@ums/shared';
import type { FieldDef, FormValues } from '@/components/forms/fields';

export type GroupKey = 'students' | 'teachers' | 'office';

export interface UserGroup {
  key: GroupKey;
  title: string;
  singular: string;
  roles: string;
  /** Set when this group supports CSV import. */
  importKind?: 'student' | 'teacher';
  createFields: FieldDef[];
  /** Login IDs are fixed, so edit forms leave them out. */
  editFields: FieldDef[];
  empty: FormValues;
  toForm: (user: UserDto) => FormValues;
}

const name: FieldDef = { name: 'name', label: 'Full name', kind: 'text', isWide: true };
const email: FieldDef = { name: 'email', label: 'Email', kind: 'email', isWide: true };
const cohort: FieldDef = {
  name: 'cohort',
  label: 'Cohort',
  kind: 'select',
  optionsPath: '/academics/cohorts/options',
  isWide: true,
};
const department: FieldDef = {
  name: 'department',
  label: 'Department',
  kind: 'select',
  optionsPath: '/academics/departments/options',
  isWide: true,
};
const unavailable: FieldDef = {
  name: 'unavailableSlots',
  label: 'Not available',
  kind: 'slots',
  hint: 'Choose the periods when this teacher cannot teach.',
  isWide: true,
};
const maxPeriods: FieldDef = { name: 'maxPeriodsPerDay', label: 'Most periods per day', kind: 'number' };

export const userGroups: Record<GroupKey, UserGroup> = {
  students: {
    key: 'students',
    title: 'Students',
    singular: 'student',
    roles: 'student',
    importKind: 'student',
    createFields: [
      {
        name: 'studentId',
        label: 'Student ID',
        kind: 'text',
        placeholder: university.studentId.example,
        hint: 'Year, semester, department code and serial number. It is also the login ID.',
        isWide: true,
      },
      name,
      email,
      cohort,
    ],
    editFields: [name, email, cohort],
    empty: { studentId: '', name: '', email: '', cohort: '' },
    toForm: (user) => ({ name: user.name, email: user.email, cohort: user.student?.cohort.id ?? '' }),
  },
  teachers: {
    key: 'teachers',
    title: 'Teachers',
    singular: 'teacher',
    roles: 'teacher',
    importKind: 'teacher',
    createFields: [
      { name: 'employeeId', label: 'Employee ID', kind: 'text', hint: 'It is also the login ID.' },
      maxPeriods,
      name,
      email,
      department,
      unavailable,
    ],
    editFields: [name, email, department, maxPeriods, unavailable],
    empty: { employeeId: '', name: '', email: '', department: '', maxPeriodsPerDay: 4, unavailableSlots: [] },
    toForm: (user) => ({
      name: user.name,
      email: user.email,
      department: user.teacher?.department.id ?? '',
      maxPeriodsPerDay: user.teacher?.maxPeriodsPerDay ?? 4,
      unavailableSlots: user.teacher?.unavailableSlots ?? [],
    }),
  },
  office: {
    key: 'office',
    title: 'Admin and staff',
    singular: 'office account',
    roles: 'admin,staff',
    createFields: [
      { name: 'loginId', label: 'Login ID', kind: 'text' },
      {
        name: 'role',
        label: 'Role',
        kind: 'select',
        options: [
          { id: 'staff', label: 'Registrar staff' },
          { id: 'admin', label: 'Administrator' },
        ],
      },
      name,
      email,
    ],
    editFields: [name, email],
    empty: { loginId: '', role: 'staff', name: '', email: '' },
    toForm: (user) => ({ name: user.name, email: user.email }),
  },
};
