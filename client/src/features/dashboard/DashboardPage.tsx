import { useCurrentUser } from '@/features/auth/AuthProvider';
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
  const Dashboard = dashboards[useCurrentUser().role];
  return <Dashboard />;
}
