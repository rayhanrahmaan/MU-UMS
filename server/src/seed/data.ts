import type { CourseMeeting, Term } from '@ums/shared';

// All people here are invented. Emails use example.com, which never delivers mail.
export const DEMO_PASSWORD = 'Demo@2027';

export const programs = [
  { name: 'B.Sc. (Engg.) in Computer Science and Engineering', department: 'CSE', totalCredits: 160 },
  { name: 'B.Sc. (Engg.) in Software Engineering', department: 'SWE', totalCredits: 160 },
  { name: 'B.Sc. (Engg.) in Electrical & Electronic Engineering', department: 'EEE', totalCredits: 160 },
  { name: 'Bachelor of Business Administration', department: 'BBA', totalCredits: 130 },
];

const CSE = programs[0]!.name;

/** Student IDs of a cohort start with `intake` and count up from `firstSerial`. */
export const cohorts = [
  { label: 'CSE-59-A', batch: 59, program: CSE, size: 40, intake: '232', firstSerial: 1, students: 14 },
  { label: 'CSE-59-B', batch: 59, program: CSE, size: 40, intake: '232', firstSerial: 41, students: 12 },
  { label: 'CSE-60-A', batch: 60, program: CSE, size: 40, intake: '241', firstSerial: 1, students: 12 },
  { label: 'CSE-61-A', batch: 61, program: CSE, size: 35, intake: '251', firstSerial: 1, students: 10 },
];

const theory = (perWeek = 2): CourseMeeting => ({ kind: 'theory', perWeek, length: 1, roomType: 'classroom' });
const lab = (roomType: CourseMeeting['roomType'] = 'computer_lab'): CourseMeeting => ({
  kind: 'lab',
  perWeek: 1,
  length: 2,
  roomType,
});

interface SeedCourse {
  code: string;
  title: string;
  credits: number;
  department: string;
  prerequisites?: string[];
  meetings: CourseMeeting[];
}

// A prerequisite must come before the course that needs it.
export const courses: SeedCourse[] = [
  { code: 'CSE-111', title: 'Structured Programming', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-112', title: 'Structured Programming Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-121', title: 'Discrete Mathematics', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'EEE-111', title: 'Basic Electrical Circuits', credits: 3, department: 'EEE', meetings: [theory()] },
  { code: 'CSE-211', title: 'Data Structures', credits: 3, department: 'CSE', prerequisites: ['CSE-111'], meetings: [theory()] },
  { code: 'CSE-212', title: 'Data Structures Lab', credits: 1.5, department: 'CSE', prerequisites: ['CSE-112'], meetings: [lab()] },
  { code: 'CSE-221', title: 'Object Oriented Programming', credits: 3, department: 'CSE', prerequisites: ['CSE-111'], meetings: [theory()] },
  { code: 'CSE-231', title: 'Digital Logic Design', credits: 3, department: 'CSE', prerequisites: ['EEE-111'], meetings: [theory()] },
  { code: 'CSE-232', title: 'Digital Logic Design Lab', credits: 1.5, department: 'CSE', meetings: [lab('hardware_lab')] },
  { code: 'CSE-311', title: 'Algorithm Design and Analysis', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-321', title: 'Database Management Systems', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-322', title: 'Database Management Systems Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-331', title: 'Operating Systems', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-341', title: 'Computer Networks', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-411', title: 'Artificial Intelligence', credits: 3, department: 'CSE', prerequisites: ['CSE-311'], meetings: [theory()] },
  { code: 'ENG-101', title: 'English for Academic Purposes', credits: 3, department: 'ENG', meetings: [theory()] },
  { code: 'ECO-201', title: 'Engineering Economics', credits: 2, department: 'ECO', meetings: [theory(1)] },
];

export const rooms = [
  { name: 'Room 301', type: 'classroom', capacity: 45 },
  { name: 'Room 302', type: 'classroom', capacity: 45 },
  { name: 'Room 303', type: 'classroom', capacity: 60 },
  { name: 'Room 304', type: 'classroom', capacity: 40 },
  { name: 'Computer Lab 1', type: 'computer_lab', capacity: 40 },
  { name: 'Computer Lab 2', type: 'computer_lab', capacity: 40 },
  { name: 'Electronics Lab', type: 'hardware_lab', capacity: 40 },
] as const;

interface SeedSemester {
  term: Term;
  year: number;
  startDate: string;
  endDate: string;
  opensAt: string;
  closesAt: string;
}

// Demo dates, not the official academic calendar.
export const semesters: SeedSemester[] = [
  { term: 'summer', year: 2026, startDate: '2026-05-17', endDate: '2026-09-10', opensAt: '2026-05-03', closesAt: '2026-05-24' },
  { term: 'autumn', year: 2026, startDate: '2026-09-20', endDate: '2026-12-24', opensAt: '2026-09-06', closesAt: '2026-09-27' },
  { term: 'spring', year: 2027, startDate: '2027-01-10', endDate: '2027-05-06', opensAt: '2026-12-20', closesAt: '2027-01-24' },
];

export const teachers = [
  { employeeId: 'T-1001', name: 'Nafisa Rahman Chowdhury', department: 'CSE' },
  { employeeId: 'T-1002', name: 'Tanvir Hasan Mahdi', department: 'CSE' },
  { employeeId: 'T-1003', name: 'Sadia Islam Mitu', department: 'CSE' },
  { employeeId: 'T-1004', name: 'Imtiaz Ahmed Rafi', department: 'CSE' },
  { employeeId: 'T-1005', name: 'Farhana Yasmin Lopa', department: 'CSE' },
  { employeeId: 'T-1006', name: 'Arif Mahmud Sohel', department: 'EEE' },
  { employeeId: 'T-1007', name: 'Rumana Akter Shilpi', department: 'ENG' },
  { employeeId: 'T-1008', name: 'Kamrul Hasan Dipu', department: 'ECO' },
];

export const officeUsers = [
  { loginId: 'admin', email: 'admin@example.com', role: 'admin' },
  { loginId: 'registrar', email: 'registrar@example.com', role: 'staff' },
] as const;

const givenNames = [
  'Ayesha', 'Rakib', 'Tasnim', 'Sabbir', 'Nusrat', 'Fahim', 'Maliha', 'Shakil',
  'Jannatul', 'Mehedi', 'Sumaiya', 'Asif', 'Raisa', 'Nayeem', 'Lamia', 'Tahmid',
];
const familyNames = ['Siddiqua', 'Talukder', 'Noor', 'Laskar', 'Khanam', 'Bhuiyan', 'Tarafdar'];

/** The two list lengths share no factor, so the first 112 names are all different. */
export const studentName = (index: number) =>
  `${givenNames[index % givenNames.length]} ${familyNames[index % familyNames.length]}`;
