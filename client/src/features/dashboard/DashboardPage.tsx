import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/Heading';
import { EmptyState } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { AdminDashboard } from './AdminDashboard';
import { StudentDashboard } from './StudentDashboard';
import { TeacherDashboard } from './TeacherDashboard';

function StaffDashboard() {
  return (
    <>
      <PageHeader title="Transcripts" />
      <Card>
        <EmptyState title="No transcripts yet">Issued transcripts will appear here.</EmptyState>
      </Card>
    </>
  );
}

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
