import { useCurrentUser } from '@/features/auth/AuthProvider';
import { usePageTitle } from '@/lib/usePageTitle';
import { AdminDashboard } from './AdminDashboard';
import { StaffDashboard } from './StaffDashboard';
import { StudentDashboard } from './StudentDashboard';
import { TeacherDashboard } from './TeacherDashboard';

const dashboards = {
  admin: AdminDashboard,
  student: StudentDashboard,
  teacher: TeacherDashboard,
  staff: StaffDashboard,
};

export function DashboardPage() {
  usePageTitle('Dashboard');
  const Dashboard = dashboards[useCurrentUser().role];
  return <Dashboard />;
}
