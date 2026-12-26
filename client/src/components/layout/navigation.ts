import {
  Bell,
  BookOpenCheck,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  ChartLine,
  ClipboardPen,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  QrCode,
  ScrollText,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@ums/shared';

export interface NavItem {
  to: string;
  label: string;
  /** Fits under an icon in the bottom bar of the phone layout. */
  shortLabel: string;
  icon: LucideIcon;
  /** Only an exact path match counts as the current page. */
  isExact?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

const dashboard: NavItem = { to: '/app', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, isExact: true };
const ownRoutine: NavItem = { to: '/app/routine', label: 'My routine', shortLabel: 'Routine', icon: CalendarDays };
const transcripts: NavItem = { to: '/app/transcripts', label: 'Transcripts', shortLabel: 'Transcripts', icon: ScrollText };

const news: NavGroup = {
  title: 'News',
  items: [{ to: '/app/notices', label: 'Notices', shortLabel: 'Notices', icon: Bell }],
};

/** Only pages that work. Add a page here when its step is built. */
export const navigation: Record<Role, NavGroup[]> = {
  admin: [
    {
      title: 'Overview',
      items: [dashboard, { to: '/app/analytics', label: 'Analytics', shortLabel: 'Analytics', icon: ChartColumn }],
    },
    {
      title: 'Planning',
      items: [
        { to: '/app/routine', label: 'Class routine', shortLabel: 'Routine', icon: CalendarDays },
        { to: '/app/sections', label: 'Sections', shortLabel: 'Sections', icon: Layers },
      ],
    },
    {
      title: 'Records',
      items: [
        { to: '/app/results', label: 'Results', shortLabel: 'Results', icon: GraduationCap },
        { to: '/app/exams', label: 'Exam schedule', shortLabel: 'Exams', icon: CalendarClock },
        { to: '/app/dues', label: 'Dues', shortLabel: 'Dues', icon: Wallet },
        transcripts,
        { to: '/app/users', label: 'Users', shortLabel: 'Users', icon: Users },
        { to: '/app/academics', label: 'Academic setup', shortLabel: 'Setup', icon: Building2 },
      ],
    },
    news,
  ],
  teacher: [
    { title: 'Overview', items: [dashboard] },
    {
      title: 'Teaching',
      items: [
        { to: '/app/attendance', label: 'Live attendance', shortLabel: 'Attendance', icon: QrCode },
        ownRoutine,
        { to: '/app/marks', label: 'Marks entry', shortLabel: 'Marks', icon: ClipboardPen },
        { to: '/app/reports', label: 'Reports', shortLabel: 'Reports', icon: ChartLine },
      ],
    },
    news,
  ],
  student: [
    { title: 'Overview', items: [dashboard] },
    {
      title: 'Studies',
      items: [
        { to: '/app/registration', label: 'Registration', shortLabel: 'Register', icon: BookOpenCheck },
        ownRoutine,
        { to: '/app/attendance', label: 'Attendance', shortLabel: 'Attendance', icon: UserCheck },
        { to: '/app/results', label: 'Results', shortLabel: 'Results', icon: GraduationCap },
        { to: '/app/planner', label: 'CGPA planner', shortLabel: 'Planner', icon: Calculator },
        { to: '/app/documents', label: 'Documents', shortLabel: 'Documents', icon: FileText },
      ],
    },
    news,
  ],
  staff: [
    { title: 'Overview', items: [dashboard] },
    { title: 'Records', items: [transcripts] },
    news,
  ],
};

/** The first four pages of a role. The menu holds the rest. */
export const mainPages = (role: Role) => navigation[role].flatMap((group) => group.items).slice(0, 4);

export const roleLabels: Record<Role, string> = {
  student: 'Student',
  teacher: 'Teacher',
  admin: 'Administrator',
  staff: 'Registrar staff',
};
