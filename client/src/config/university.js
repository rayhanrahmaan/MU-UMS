// Single source for all university branding and rules.
// Client, server and shared code import from here. Do not hardcode these values elsewhere.
export const university = {
  name: 'Metropolitan University',
  shortName: 'MU',
  systemName: 'University Management System',
  systemShortName: 'UMS',
  tagline:
    'An institution dedicated to fostering innovation, research, and academic excellence in Sylhet, Bangladesh.',
  address: {
    area: 'Bateshwar',
    city: 'Sylhet-3104',
    country: 'Bangladesh',
  },
  email: 'info@metrouni.edu.bd',
  website: 'https://metrouni.edu.bd',

  images: {
    logo: '/logo.png',
    logoWhite: '/logo-white.png',
  },

  activeSemester: { name: 'Spring 2027', term: 'spring', year: 2027 },

  stats: [
    { value: '6,000+', label: 'Active Students', icon: 'students', note: 'Learning together across eight departments.' },
    { value: '250+', label: 'Expert Faculty & Staff', icon: 'faculty', note: 'Teaching, guiding and supporting every class.' },
    { value: '100%', label: 'Permanent Campus', icon: 'campus', note: 'Classes, labs and offices in one place.' },
    { value: '10,000+', label: 'Global Alumni', icon: 'alumni', note: 'Graduates working at home and abroad.' },
  ],

  // idCode is the department part of a student ID. Only the CSE code is known.
  // An admin adds the others in the app. Departments without a known page link to the main website.
  departments: [
    {
      name: 'Computer Science and Engineering',
      short: 'CSE',
      idCode: '115',
      url: 'https://metrouni.edu.bd/sites/school-of-science-technology/computer-science-engineering',
    },
    {
      name: 'Software Engineering',
      short: 'SWE',
      idCode: null,
      url: 'https://metrouni.edu.bd/sites/school-of-science-technology/software-engineering',
    },
    {
      name: 'Electrical & Electronic Engineering',
      short: 'EEE',
      idCode: null,
      url: 'https://metrouni.edu.bd/sites/departments/electrical-electronic-engineering',
    },
    {
      name: 'Data Science',
      short: 'DS',
      idCode: null,
      url: 'https://metrouni.edu.bd/sites/departments/data-science',
    },
    {
      name: 'Business Administration',
      short: 'BBA',
      idCode: null,
      url: 'https://metrouni.edu.bd',
    },
    {
      name: 'Economics',
      short: 'ECO',
      idCode: null,
      url: 'https://metrouni.edu.bd',
    },
    {
      name: 'English',
      short: 'ENG',
      idCode: null,
      url: 'https://metrouni.edu.bd',
    },
    {
      name: 'Law & Justice',
      short: 'LAW',
      idCode: null,
      url: 'https://metrouni.edu.bd',
    },
  ],

  // Example: 232-115-001 = year 2023, semester 2 (Summer), department 115, serial 001.
  studentId: {
    pattern: '^\\d{2}[1-3]-\\d{3}-\\d{3}$',
    example: '232-115-001',
  },

  // 0 = Sunday ... 6 = Saturday
  workingDays: [0, 1, 2, 3, 4],

  // A gap between two periods is the break.
  periods: [
    { start: '09:00', end: '10:15' },
    { start: '10:15', end: '11:30' },
    { start: '11:30', end: '12:45' },
    { start: '13:30', end: '14:45' },
    { start: '14:45', end: '16:00' },
  ],

  // UGC grading scale, highest first.
  gradeScale: [
    { min: 80, grade: 'A+', point: 4.0 },
    { min: 75, grade: 'A', point: 3.75 },
    { min: 70, grade: 'A-', point: 3.5 },
    { min: 65, grade: 'B+', point: 3.25 },
    { min: 60, grade: 'B', point: 3.0 },
    { min: 55, grade: 'B-', point: 2.75 },
    { min: 50, grade: 'C+', point: 2.5 },
    { min: 45, grade: 'C', point: 2.25 },
    { min: 40, grade: 'D', point: 2.0 },
    { min: 0, grade: 'F', point: 0.0 },
  ],

  documents: {
    signatory: 'Controller of Examinations',
    mark: 'SPECIMEN',
  },

  // The website shows it once per page, at the bottom.
  projectNotice: 'Student project, not an official Metropolitan University service.',
};
