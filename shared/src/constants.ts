export const API_BASE = '/api/v1';

export const ROLES = ['student', 'teacher', 'admin', 'staff'] as const;
export type Role = (typeof ROLES)[number];

/** Tabs on the login card. Registrar staff sign in through the admin tab. */
export const PORTALS = ['student', 'teacher', 'admin'] as const;
export type Portal = (typeof PORTALS)[number];
export const portalForRole = (role: Role): Portal => (role === 'staff' ? 'admin' : role);

/** Order matters: the position gives the semester digit in a student ID (1, 2, 3). */
export const TERMS = ['spring', 'summer', 'autumn'] as const;
export type Term = (typeof TERMS)[number];

export const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const MEETING_KINDS = ['theory', 'lab'] as const;
export type MeetingKind = (typeof MEETING_KINDS)[number];

export const ROOM_TYPES = ['classroom', 'computer_lab', 'hardware_lab'] as const;
export type RoomType = (typeof ROOM_TYPES)[number];
export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  classroom: 'Classroom',
  computer_lab: 'Computer lab',
  hardware_lab: 'Hardware lab',
};

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const CSV_IMPORT_MAX_ROWS = 300;
