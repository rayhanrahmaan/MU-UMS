import type { AccountStatus } from './accounts';
import type { MeetingKind, ResultStatus, Role, RoomType, Term } from './constants';
import type { Period } from './periods';

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** One problem with one input field. `path` uses dots, for example "meetings.0.length". */
export interface FieldIssue {
  path: string;
  message: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DepartmentDto {
  id: string;
  name: string;
  short: string;
  idCode: string | null;
  isArchived: boolean;
}

export interface Ref {
  id: string;
  label: string;
}

export interface ProgramDto {
  id: string;
  name: string;
  department: Ref;
  totalCredits: number;
  isArchived: boolean;
}

export interface CohortDto {
  id: string;
  program: Ref;
  batch: number;
  label: string;
  size: number;
  isArchived: boolean;
}

export interface CourseMeeting {
  kind: MeetingKind;
  perWeek: number;
  length: number;
  roomType: RoomType;
}

export interface CourseDto {
  id: string;
  code: string;
  title: string;
  credits: number;
  department: Ref;
  prerequisites: Ref[];
  meetings: CourseMeeting[];
  isArchived: boolean;
}

export interface RoomDto {
  id: string;
  name: string;
  type: RoomType;
  capacity: number;
  isArchived: boolean;
}

export interface SemesterDto {
  id: string;
  name: string;
  term: Term;
  year: number;
  startDate: string;
  endDate: string;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  maxCredits: number;
  workingDays: number[];
  periods: Period[];
  isActive: boolean;
  isArchived: boolean;
}

export interface MarkPart {
  name: string;
  max: number;
}

export interface SectionDto {
  id: string;
  course: Ref & { title: string; credits: number };
  semester: Ref;
  label: string;
  teacher: Ref;
  cohort: Ref | null;
  capacity: number;
  enrolledCount: number;
  markDistribution: MarkPart[];
  resultStatus: ResultStatus;
  isArchived: boolean;
}

/** What a student has reached so far, from published results only. */
export interface AcademicSummaryDto {
  batch: number;
  /** Null while no result is published. */
  cgpa: number | null;
  completedCredits: number;
  /** Credits of the whole program. */
  totalCredits: number;
  /** Oldest first. `cgpa` is the value at the end of that semester. */
  semesters: { name: string; cgpa: number }[];
}

export interface StudentProfile {
  id: string;
  studentId: string;
  name: string;
  program: Ref;
  cohort: Ref;
  duesCleared: boolean;
}

export interface TeacherProfile {
  id: string;
  employeeId: string;
  name: string;
  department: Ref;
  maxPeriodsPerDay: number;
  /** Slot keys such as "0-1" when the teacher cannot teach. */
  unavailableSlots: string[];
}

export interface UserDto {
  id: string;
  email: string;
  loginId: string;
  role: Role;
  name: string;
  status: AccountStatus;
  /** Only true for an older account that still has a password from the administrator. */
  mustChangePassword: boolean;
  student: StudentProfile | null;
  teacher: TeacherProfile | null;
}

export interface SessionDto {
  accessToken: string;
  user: UserDto;
}

/** The only time that a code leaves the server. */
export interface IssuedCode {
  name: string;
  loginId: string;
  email: string;
  code: string;
  expiresAt: string;
}

export interface CsvRowError {
  row: number;
  field: string;
  message: string;
}

export interface CsvImportResult {
  totalRows: number;
  errors: CsvRowError[];
  created: IssuedCode[];
}

export interface SetupSummaryDto {
  departments: number;
  departmentsWithoutIdCode: number;
  programs: number;
  cohorts: number;
  courses: number;
  rooms: number;
  students: number;
  teachers: number;
  activeSemester: string | null;
}
