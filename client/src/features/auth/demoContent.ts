// Sample content for the login page. It is invented and is not university news.
// The notices and events API replaces this file in Step 5.

export interface PublicNotice {
  id: string;
  category: string;
  title: string;
  /** Calendar date, for example 2026-12-20. */
  date: string;
  summary: string;
  body: string[];
}

export interface PublicEvent {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  place: string;
}

export const demoNotices: PublicNotice[] = [
  {
    id: 'registration',
    category: 'Registration',
    title: 'Course registration for the new semester',
    date: '2026-12-20',
    summary: 'Choose your sections before the window closes. Seats are given in the order of registration.',
    body: [
      'Course registration for the new semester is open. Sign in with your student account to see the sections on offer for your cohort.',
      'The system checks prerequisites, the credit limit and time clashes while you choose. If a section is full, pick another section of the same course.',
      'Review your list before the window closes. After that, only the administrator can make changes.',
    ],
  },
  {
    id: 'routine',
    category: 'Academic',
    title: 'Class routine will be shared before the first week',
    date: '2026-12-17',
    summary: 'Your personal routine will show each class with its room, teacher and time.',
    body: [
      'The class routine is being prepared. Once it is published, each student and teacher will see a personal routine after signing in.',
      'Rooms can change during the first week, so check the routine again on the morning of each class.',
    ],
  },
  {
    id: 'account-safety',
    category: 'Account',
    title: 'Keep your account safe',
    date: '2026-12-13',
    summary: 'Replace your temporary password at first sign-in and never share it with anyone.',
    body: [
      'New accounts start with a temporary password. The system asks you to choose your own password the first time you sign in.',
      'Use a password that you do not use anywhere else. Do not share it, not even with classmates or staff.',
      'If you forget it, ask the administrator for a new temporary password. Bring your ID card with you.',
    ],
  },
];

export const demoEvents: PublicEvent[] = [
  {
    id: 'orientation',
    title: 'New student orientation',
    startsAt: '2027-01-10T10:00:00+06:00',
    endsAt: '2027-01-10T12:30:00+06:00',
    place: 'Main auditorium',
  },
  {
    id: 'programming-workshop',
    title: 'Beginner programming workshop',
    startsAt: '2027-01-20T14:00:00+06:00',
    endsAt: '2027-01-20T16:00:00+06:00',
    place: 'Computer Lab 1',
  },
  {
    id: 'project-showcase',
    title: 'Student project showcase',
    startsAt: '2027-02-04T11:00:00+06:00',
    endsAt: '2027-02-04T15:00:00+06:00',
    place: 'Ground floor lobby',
  },
];
