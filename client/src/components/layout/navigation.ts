import { Building2, LayoutDashboard, Users, type LucideIcon } from 'lucide-react';
import type { Role } from '@ums/shared';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  /** Only an exact path match counts as the current page. */
  isExact?: boolean;
}

export const navigation: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, roles: ['student', 'teacher', 'admin', 'staff'], isExact: true },
  { to: '/app/academics', label: 'Academic setup', icon: Building2, roles: ['admin'] },
  { to: '/app/users', label: 'Users', icon: Users, roles: ['admin'] },
];

export const roleLabels: Record<Role, string> = {
  student: 'Student',
  teacher: 'Teacher',
  admin: 'Administrator',
  staff: 'Registrar staff',
};
