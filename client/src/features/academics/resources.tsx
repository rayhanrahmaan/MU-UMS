import type { ReactNode } from 'react';
import {
  ROOM_TYPE_LABELS,
  ROOM_TYPES,
  TERMS,
  university,
  type CohortDto,
  type CourseDto,
  type DepartmentDto,
  type ProgramDto,
  type RoomDto,
  type SemesterDto,
} from '@ums/shared';
import type { FieldDef, FormValues } from '@/components/forms/fields';
import { Badge } from '@/components/ui/Badge';
import type { Column } from '@/components/ui/DataTable';
import { formatDay, formatMoment, toLocalInput } from '@/lib/format';

export interface AcademicRecord {
  id: string;
  isArchived: boolean;
}

export interface ResourceView<T extends AcademicRecord> {
  path: string;
  title: string;
  singular: string;
  description: string;
  columns: Column<T>[];
  fields: FieldDef[];
  empty: FormValues;
  toForm: (row: T) => FormValues;
  nameOf: (row: T) => string;
}

const optionsPath = (resource: string) => `/academics/${resource}/options`;

const departments: ResourceView<DepartmentDto> = {
  path: 'departments',
  title: 'Departments',
  singular: 'department',
  description: 'The ID code is the department part of every student ID. Students can only be added once it is set.',
  columns: [
    { header: 'Name', cell: (row) => row.name },
    { header: 'Short name', cell: (row) => row.short },
    { header: 'Student ID code', cell: (row) => row.idCode ?? <Badge tone="caution">Not set</Badge> },
  ],
  fields: [
    { name: 'name', label: 'Name', kind: 'text', isWide: true },
    { name: 'short', label: 'Short name', kind: 'text', placeholder: 'CSE' },
    { name: 'idCode', label: 'Student ID code', kind: 'text', isOptional: true, hint: 'The 3-digit code used by the university.' },
  ],
  empty: { name: '', short: '', idCode: '' },
  toForm: ({ name, short, idCode }) => ({ name, short, idCode: idCode ?? '' }),
  nameOf: (row) => row.name,
};

const programs: ResourceView<ProgramDto> = {
  path: 'programs',
  title: 'Programs',
  singular: 'program',
  description: 'Degree programs and the credits a student needs to complete them.',
  columns: [
    { header: 'Name', cell: (row) => row.name },
    { header: 'Department', cell: (row) => row.department.label },
    { header: 'Total credits', cell: (row) => row.totalCredits, isNumeric: true },
  ],
  fields: [
    { name: 'name', label: 'Name', kind: 'text', isWide: true },
    { name: 'department', label: 'Department', kind: 'select', optionsPath: optionsPath('departments') },
    { name: 'totalCredits', label: 'Total credits', kind: 'number' },
  ],
  empty: { name: '', department: '', totalCredits: '' },
  toForm: (row) => ({ name: row.name, department: row.department.id, totalCredits: row.totalCredits }),
  nameOf: (row) => row.name,
};

const cohorts: ResourceView<CohortDto> = {
  path: 'cohorts',
  title: 'Batch-Sections',
  singular: 'Batch-Section',
  description: 'A Batch-Section is one class group of a batch. Its students share a routine.',
  columns: [
    { header: 'Label', cell: (row) => row.label },
    { header: 'Program', cell: (row) => row.program.label },
    { header: 'Batch', cell: (row) => row.batch, isNumeric: true },
    { header: 'Size', cell: (row) => row.size, isNumeric: true },
  ],
  fields: [
    { name: 'program', label: 'Program', kind: 'select', optionsPath: optionsPath('programs'), isWide: true },
    { name: 'label', label: 'Label', kind: 'text', placeholder: 'CSE-59-A', isWide: true },
    { name: 'batch', label: 'Batch', kind: 'number' },
    { name: 'size', label: 'Size', kind: 'number', hint: 'Used to choose rooms that are large enough.' },
  ],
  empty: { program: '', label: '', batch: '', size: '' },
  toForm: (row) => ({ program: row.program.id, label: row.label, batch: row.batch, size: row.size }),
  nameOf: (row) => row.label,
};

const describeMeeting = ({ kind, perWeek, length }: CourseDto['meetings'][number]) =>
  `${perWeek} ${kind}${length > 1 ? `, ${length} periods` : ''}`;

const courses: ResourceView<CourseDto> = {
  path: 'courses',
  title: 'Courses',
  singular: 'course',
  description: 'Weekly classes tell the routine how many slots a course needs and in which kind of room.',
  columns: [
    { header: 'Code', cell: (row) => <span className="whitespace-nowrap">{row.code}</span> },
    { header: 'Title', cell: (row) => row.title },
    { header: 'Credits', cell: (row) => row.credits, isNumeric: true },
    { header: 'Department', cell: (row) => row.department.label },
    { header: 'Weekly classes', cell: (row) => row.meetings.map(describeMeeting).join('; ') },
    { header: 'Prerequisites', cell: (row) => row.prerequisites.map((item) => item.label).join(', ') || 'None' },
  ],
  fields: [
    { name: 'code', label: 'Code', kind: 'text', placeholder: 'CSE-311' },
    { name: 'credits', label: 'Credits', kind: 'number' },
    { name: 'title', label: 'Title', kind: 'text', isWide: true },
    { name: 'department', label: 'Department', kind: 'select', optionsPath: optionsPath('departments'), isWide: true },
    { name: 'meetings', label: 'Weekly classes', kind: 'meetings', isWide: true },
    { name: 'prerequisites', label: 'Prerequisites', kind: 'multi', optionsPath: optionsPath('courses'), isOptional: true, isWide: true },
  ],
  empty: {
    code: '',
    credits: '',
    title: '',
    department: '',
    prerequisites: [],
    meetings: [{ kind: 'theory', perWeek: 2, length: 1, roomType: 'classroom' }],
  },
  toForm: (row) => ({
    code: row.code,
    credits: row.credits,
    title: row.title,
    department: row.department.id,
    prerequisites: row.prerequisites.map((item) => item.id),
    meetings: row.meetings,
  }),
  nameOf: (row) => row.code,
};

const rooms: ResourceView<RoomDto> = {
  path: 'rooms',
  title: 'Rooms',
  singular: 'room',
  description: 'The routine only places a class in a room of the right type and size.',
  columns: [
    { header: 'Name', cell: (row) => row.name },
    { header: 'Type', cell: (row) => ROOM_TYPE_LABELS[row.type] },
    { header: 'Capacity', cell: (row) => row.capacity, isNumeric: true },
  ],
  fields: [
    { name: 'name', label: 'Name', kind: 'text', isWide: true },
    {
      name: 'type',
      label: 'Type',
      kind: 'select',
      options: ROOM_TYPES.map((type) => ({ id: type, label: ROOM_TYPE_LABELS[type] })),
    },
    { name: 'capacity', label: 'Capacity', kind: 'number' },
  ],
  empty: { name: '', type: 'classroom', capacity: '' },
  toForm: ({ name, type, capacity }) => ({ name, type, capacity }),
  nameOf: (row) => row.name,
};

function registrationText(row: SemesterDto): ReactNode {
  if (!row.registrationOpensAt || !row.registrationClosesAt) return 'Not set';
  return `${formatMoment(row.registrationOpensAt)} to ${formatMoment(row.registrationClosesAt)}`;
}

const semesters: ResourceView<SemesterDto> = {
  path: 'semesters',
  title: 'Semesters',
  singular: 'semester',
  description: 'Only one semester is active. A gap between two periods is the break.',
  columns: [
    {
      header: 'Name',
      cell: (row) => (
        <span className="inline-flex flex-wrap items-center gap-2">
          {row.name} {row.isActive && <Badge tone="positive">Active</Badge>}
        </span>
      ),
    },
    { header: 'Dates', cell: (row) => `${formatDay(row.startDate)} to ${formatDay(row.endDate)}` },
    { header: 'Registration', cell: registrationText },
    { header: 'Credit limit', cell: (row) => row.maxCredits, isNumeric: true },
  ],
  fields: [
    {
      name: 'term',
      label: 'Term',
      kind: 'select',
      options: TERMS.map((term) => ({ id: term, label: `${term[0]!.toUpperCase()}${term.slice(1)}` })),
    },
    { name: 'year', label: 'Year', kind: 'number' },
    { name: 'startDate', label: 'First day', kind: 'date' },
    { name: 'endDate', label: 'Last day', kind: 'date' },
    { name: 'registrationOpensAt', label: 'Registration opens', kind: 'datetime', isOptional: true },
    { name: 'registrationClosesAt', label: 'Registration closes', kind: 'datetime', isOptional: true },
    { name: 'maxCredits', label: 'Credit limit per student', kind: 'number' },
    { name: 'workingDays', label: 'Working days', kind: 'days', isWide: true },
    { name: 'periods', label: 'Class periods', kind: 'periods', isWide: true },
  ],
  empty: {
    term: '',
    year: '',
    startDate: '',
    endDate: '',
    registrationOpensAt: '',
    registrationClosesAt: '',
    maxCredits: 21,
    workingDays: university.workingDays,
    periods: university.periods,
  },
  toForm: (row) => ({
    term: row.term,
    year: row.year,
    startDate: row.startDate,
    endDate: row.endDate,
    registrationOpensAt: toLocalInput(row.registrationOpensAt),
    registrationClosesAt: toLocalInput(row.registrationClosesAt),
    maxCredits: row.maxCredits,
    workingDays: row.workingDays,
    periods: row.periods,
  }),
  nameOf: (row) => row.name,
};

export const resourceViews = { departments, programs, cohorts, courses, rooms, semesters } as unknown as Record<
  string,
  ResourceView<AcademicRecord>
>;
