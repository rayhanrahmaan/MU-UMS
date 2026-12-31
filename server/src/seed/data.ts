import type { CourseMeeting, NoticeAudience, NoticeCategory, Role, Term } from '@ums/shared';

// All people here are invented. Emails use example.com, which never delivers mail.
// The sign-in also recognises demo accounts by this domain.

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
  // Without students. They only fill the large draft of the routine generator.
  { label: 'CSE-58-A', batch: 58, program: CSE, size: 40, intake: '223', firstSerial: 1, students: 0 },
  { label: 'CSE-62-A', batch: 62, program: CSE, size: 40, intake: '253', firstSerial: 1, students: 0 },
];

/** Students added after the first version of the demo. They come last, so nobody else gets a new name. */
export const moreStudents = [
  { cohort: 'CSE-59-A', firstSerial: 15, students: 11 },
  { cohort: 'CSE-59-B', firstSerial: 53, students: 8 },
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
  { code: 'CSE-400', title: 'Computer Graphics & Image Processing', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-321', title: 'Database Management Systems', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-322', title: 'Database Management Systems Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-331', title: 'Operating Systems', credits: 3, department: 'CSE', prerequisites: ['CSE-211'], meetings: [theory()] },
  { code: 'CSE-341', title: 'Computer Networks', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-411', title: 'Artificial Intelligence', credits: 3, department: 'CSE', prerequisites: ['CSE-400'], meetings: [theory()] },
  { code: 'CSE-122', title: 'Computer Fundamentals Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-412', title: 'Artificial Intelligence Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-421', title: 'Software Engineering', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-431', title: 'Computer Graphics', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-432', title: 'Computer Graphics Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-441', title: 'Compiler Design', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-451', title: 'Machine Learning', credits: 3, department: 'CSE', meetings: [theory()] },
  { code: 'CSE-452', title: 'Machine Learning Lab', credits: 1.5, department: 'CSE', meetings: [lab()] },
  { code: 'CSE-461', title: 'Information Security', credits: 3, department: 'CSE', meetings: [theory()] },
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
  { term: 'summer', year: 2027, startDate: '2027-05-30', endDate: '2027-09-16', opensAt: '2027-05-16', closesAt: '2027-06-06' },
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
  { loginId: 'admin', name: 'Mahbub Alam Chowdhury', email: 'admin@example.com', role: 'admin' },
  { loginId: 'registrar', name: 'Shirin Akhter Dola', email: 'registrar@example.com', role: 'staff' },
] as const;

const givenNames = [
  'Ayesha', 'Rakib', 'Tasnim', 'Sabbir', 'Nusrat', 'Fahim', 'Maliha', 'Shakil',
  'Jannatul', 'Mehedi', 'Sumaiya', 'Asif', 'Raisa', 'Nayeem', 'Lamia', 'Tahmid',
];
const familyNames = ['Siddiqua', 'Talukder', 'Noor', 'Laskar', 'Khanam', 'Bhuiyan', 'Tarafdar'];

/** The two list lengths share no factor, so the first 112 names are all different. */
export const studentName = (index: number) =>
  `${givenNames[index % givenNames.length]} ${familyNames[index % familyNames.length]}`;

/** Slots when a teacher cannot teach, so the routine grid has an example of it. */
export const unavailable = [
  { employeeId: 'T-1001', slots: ['0-3', '0-4'] },
  { employeeId: 'T-1004', slots: ['4-3', '4-4'] },
];

/** Both cohorts take these courses. Results of past semesters are published. */
export const pastSemesters = [
  {
    semester: 'Summer 2026',
    courses: [
      ['CSE-111', 'T-1001'],
      ['CSE-112', 'T-1002'],
      ['CSE-121', 'T-1003'],
      ['EEE-111', 'T-1006'],
    ],
  },
  {
    semester: 'Autumn 2026',
    courses: [
      ['CSE-211', 'T-1001'],
      ['CSE-212', 'T-1002'],
      ['CSE-221', 'T-1004'],
      ['CSE-231', 'T-1006'],
    ],
  },
] as const;

/** This student failed Data Structures, so several courses report a missing prerequisite. */
export const failedResult = { studentId: '232-115-014', course: 'CSE-211' };

interface SeedSection {
  course: string;
  label: string;
  teacher: string;
  cohort: string | null;
  capacity: number;
  room: string;
  /** Day and first period of each weekly class. */
  slots: [day: number, startPeriod: number][];
}

// CSE-400 B meets at the same time as CSE-321 A. That is the time clash of the demo.
export const activeSections: SeedSection[] = [
  { course: 'CSE-400', label: 'A', teacher: 'T-1001', cohort: 'CSE-59-A', capacity: 40, room: 'Room 301', slots: [[0, 0], [2, 0]] },
  { course: 'CSE-321', label: 'A', teacher: 'T-1002', cohort: 'CSE-59-A', capacity: 40, room: 'Room 301', slots: [[0, 1], [2, 1]] },
  { course: 'CSE-322', label: 'A', teacher: 'T-1002', cohort: 'CSE-59-A', capacity: 40, room: 'Computer Lab 1', slots: [[4, 1]] },
  { course: 'CSE-331', label: 'A', teacher: 'T-1003', cohort: 'CSE-59-A', capacity: 12, room: 'Room 301', slots: [[1, 0], [3, 0]] },
  { course: 'CSE-341', label: 'A', teacher: 'T-1004', cohort: 'CSE-59-A', capacity: 40, room: 'Room 301', slots: [[1, 1], [3, 1]] },
  { course: 'ECO-201', label: 'A', teacher: 'T-1008', cohort: 'CSE-59-A', capacity: 40, room: 'Room 301', slots: [[4, 0]] },
  { course: 'CSE-400', label: 'B', teacher: 'T-1001', cohort: 'CSE-59-B', capacity: 40, room: 'Room 302', slots: [[0, 1], [2, 1]] },
  { course: 'CSE-321', label: 'B', teacher: 'T-1002', cohort: 'CSE-59-B', capacity: 40, room: 'Room 302', slots: [[0, 0], [2, 0]] },
  { course: 'CSE-322', label: 'B', teacher: 'T-1002', cohort: 'CSE-59-B', capacity: 40, room: 'Computer Lab 1', slots: [[4, 3]] },
  { course: 'CSE-331', label: 'B', teacher: 'T-1003', cohort: 'CSE-59-B', capacity: 40, room: 'Room 302', slots: [[1, 1], [3, 1]] },
  { course: 'CSE-341', label: 'B', teacher: 'T-1004', cohort: 'CSE-59-B', capacity: 40, room: 'Room 302', slots: [[1, 0], [3, 0]] },
  { course: 'ECO-201', label: 'B', teacher: 'T-1008', cohort: 'CSE-59-B', capacity: 40, room: 'Room 302', slots: [[4, 1]] },
  // Open to all cohorts. Nobody passed CSE-400 yet, so this shows a missing prerequisite.
  { course: 'CSE-411', label: 'A', teacher: 'T-1005', cohort: null, capacity: 40, room: 'Room 303', slots: [[1, 3], [3, 3]] },
];

/** Classes that the draft leaves without a place, as "course label" and the position in `slots`. */
export const openInDraft: [section: string, slot: number][] = [
  ['CSE-331 A', 1],
  ['CSE-341 B', 0],
  ['CSE-341 B', 1],
  ['CSE-322 B', 0],
];
export const lockedInDraft: [section: string, slot: number] = ['CSE-400 A', 0];

/**
 * Fills CSE-331 A to the last seat, gives the demo student one course to start with,
 * and fills both sections of T-1001. The student who failed CSE-211 cannot take CSE-400.
 */
export const registrations = [
  { section: 'CSE-331 A', cohort: 'CSE-59-A', fromSerial: 2, toSerial: 13 },
  { section: 'CSE-321 A', cohort: 'CSE-59-A', fromSerial: 1, toSerial: 1 },
  { section: 'CSE-400 A', cohort: 'CSE-59-A', fromSerial: 1, toSerial: 999, except: [failedResult.studentId] },
  { section: 'CSE-400 B', cohort: 'CSE-59-B', fromSerial: 1, toSerial: 999 },
];

/** The demo student is always in this section, because the attendance demo needs it. */
export const fixedRegistration = { studentId: '232-115-001', section: 'CSE-400 A' };

export const attendanceSections = ['CSE-400 A', 'CSE-400 B'];
/** Two classes a week for five weeks. */
export const attendanceClasses = 10;
/** This section has all marks except one part of the last students, so it is quick to finish and submit. */
export const startedMarks = { section: 'CSE-400 A', openPart: 'Final', openStudents: 6 };
/** Positions in the student list of a section. These students stay below 75%. */
export const oftenAbsent = [5, 11];

/** This student has one issued transcript, so the public page has something to show. */
export const transcriptStudent = '232-115-001';

/** Both sections of a course sit on the same day. `day` counts from the first exam day, a Sunday. */
export const exams = [
  { section: 'CSE-400 A', day: 0, room: 'Room 301' },
  { section: 'CSE-400 B', day: 0, room: 'Room 302' },
  { section: 'CSE-321 A', day: 2, room: 'Room 301' },
  { section: 'CSE-321 B', day: 2, room: 'Room 302' },
  { section: 'CSE-331 A', day: 4, room: 'Room 301' },
  { section: 'CSE-331 B', day: 4, room: 'Room 302' },
  { section: 'CSE-341 A', day: 7, room: 'Room 301' },
  { section: 'CSE-341 B', day: 7, room: 'Room 302' },
  { section: 'ECO-201 A', day: 9, room: 'Room 301' },
  { section: 'ECO-201 B', day: 9, room: 'Room 302' },
  { section: 'CSE-322 A', day: 11, room: 'Computer Lab 1' },
  { section: 'CSE-322 B', day: 11, room: 'Computer Lab 2' },
  { section: 'CSE-411 A', day: 14, room: 'Room 303' },
];
export const examTime = { start: '10:00', end: '12:00' };

/** The admit card of this student stays locked. */
export const studentWithDues = '232-115-003';

/** Six cohorts with 10 weekly classes each: 8 theory classes and 2 labs of two periods. */
export const bigDraft: {
  semester: string;
  sections: [cohort: string, label: string, courses: [code: string, teacher: string][]][];
} = {
  semester: 'Summer 2027',
  sections: [
    ['CSE-58-A', 'A', [['CSE-441', 'T-1005'], ['CSE-451', 'T-1005'], ['CSE-461', 'T-1005'], ['CSE-421', 'T-1002'], ['CSE-452', 'T-1005'], ['CSE-432', 'T-1001']]],
    ['CSE-59-A', 'B', [['CSE-411', 'T-1001'], ['CSE-421', 'T-1002'], ['CSE-431', 'T-1004'], ['ENG-101', 'T-1007'], ['CSE-412', 'T-1001'], ['CSE-432', 'T-1002']]],
    ['CSE-59-B', 'C', [['CSE-411', 'T-1001'], ['CSE-421', 'T-1002'], ['CSE-431', 'T-1004'], ['ENG-101', 'T-1007'], ['CSE-412', 'T-1001'], ['CSE-432', 'T-1003']]],
    ['CSE-60-A', 'A', [['CSE-400', 'T-1005'], ['CSE-321', 'T-1002'], ['CSE-331', 'T-1003'], ['CSE-341', 'T-1004'], ['CSE-322', 'T-1002'], ['CSE-232', 'T-1006']]],
    ['CSE-61-A', 'D', [['CSE-211', 'T-1001'], ['CSE-221', 'T-1004'], ['CSE-231', 'T-1006'], ['ENG-101', 'T-1007'], ['CSE-212', 'T-1004'], ['CSE-232', 'T-1006']]],
    ['CSE-62-A', 'E', [['CSE-111', 'T-1003'], ['CSE-121', 'T-1003'], ['EEE-111', 'T-1006'], ['ENG-101', 'T-1007'], ['CSE-112', 'T-1003'], ['CSE-122', 'T-1003']]],
  ],
};

interface DemoNotice {
  /** Never change a key. It decides the ID of the record. */
  key: string;
  author: string;
  audience: NoticeAudience;
  role?: Role;
  department?: string;
  section?: string;
  category: NoticeCategory;
  title: string;
  body: string;
  daysAgo: number;
  daysLeft: number;
}

/** Invented notices. They are not news of the university. */
export const notices: DemoNotice[] = [
  {
    key: 'registration-open',
    author: 'admin',
    audience: 'public',
    category: 'Registration',
    title: 'Course registration for the new semester',
    body: 'Course registration for the new semester is open. Sign in with your student account to see the sections on offer for your Batch-Section.\n\nThe system checks prerequisites, the credit limit and time clashes while you choose. If a section is full, pick another section of the same course.\n\nReview your list before the window closes. After that, only the administrator can make changes.',
    daysAgo: 2,
    daysLeft: 90,
  },
  {
    key: 'routine-soon',
    author: 'admin',
    audience: 'public',
    category: 'Academic',
    title: 'Check your class routine before the first week',
    body: 'After signing in, each student and teacher sees a personal routine with the room, teacher and time of every class.\n\nRooms can change during the first week, so check the routine again on the morning of each class.',
    daysAgo: 5,
    daysLeft: 90,
  },
  {
    key: 'account-safety',
    author: 'admin',
    audience: 'public',
    category: 'Account',
    title: 'Keep your account safe',
    body: 'New students and teachers get an activation code from the administrator. Choose "Activate your account" on this page and set your own password. The code works once and for 14 days.\n\nUse a password that you do not use anywhere else. Do not share it, not even with classmates or staff.\n\nIf you forget it, ask the administrator for a new activation code. Bring your ID card with you.',
    daysAgo: 9,
    daysLeft: 180,
  },
  {
    key: 'dues-before-exam',
    author: 'admin',
    audience: 'role',
    role: 'student',
    category: 'Exam',
    title: 'Clear your dues before the exams',
    body: 'The admit card opens only after your dues are marked as cleared. Look at the Documents page to see your status.\n\nVisit the accounts office early. The last days before the exams are always busy.',
    daysAgo: 1,
    daysLeft: 120,
  },
  {
    key: 'marks-entry',
    author: 'admin',
    audience: 'role',
    role: 'teacher',
    category: 'Academic',
    title: 'Enter class test marks as you go',
    body: 'You can enter the marks of each part at any time. They stay hidden from students until the results are published.\n\nSubmit a section only when every mark is entered. After that, only an administrator can reopen it.',
    daysAgo: 3,
    daysLeft: 120,
  },
  {
    key: 'cse-lab-rules',
    author: 'admin',
    audience: 'department',
    department: 'CSE',
    category: 'General',
    title: 'Computer labs stay open until 16:00',
    body: 'Students of the department can use a free computer lab until 16:00 on working days. Please leave when a class starts.',
    daysAgo: 4,
    daysLeft: 120,
  },
  {
    // The course had this code first. The key stays, or the seed adds the notice a second time.
    key: 'cse-311-material',
    author: 't-1001',
    audience: 'section',
    section: 'CSE-400 A',
    category: 'Academic',
    title: 'Bring your laptop to the next class',
    body: 'We will work on a practice problem in small groups. One laptop for each group is enough.',
    daysAgo: 0,
    daysLeft: 60,
  },
];

export const events: {
  key: string;
  title: string;
  startsAt: string;
  endsAt: string;
  place: string;
  isPublic: boolean;
}[] = [
  {
    key: 'orientation',
    title: 'New student orientation',
    startsAt: '2027-01-10T10:00:00+06:00',
    endsAt: '2027-01-10T12:30:00+06:00',
    place: 'Main auditorium',
    isPublic: true,
  },
  {
    key: 'programming-workshop',
    title: 'Beginner programming workshop',
    startsAt: '2027-01-20T14:00:00+06:00',
    endsAt: '2027-01-20T16:00:00+06:00',
    place: 'Computer Lab 1',
    isPublic: true,
  },
  {
    key: 'project-showcase',
    title: 'Student project showcase',
    startsAt: '2027-02-04T11:00:00+06:00',
    endsAt: '2027-02-04T15:00:00+06:00',
    place: 'Ground floor lobby',
    isPublic: true,
  },
  {
    key: 'advising',
    title: 'Advising hour for the new semester',
    startsAt: '2027-01-13T13:30:00+06:00',
    endsAt: '2027-01-13T14:45:00+06:00',
    place: 'Room of your department',
    isPublic: false,
  },
];
