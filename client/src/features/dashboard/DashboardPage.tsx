import { PageHeader } from '@/components/ui/Heading';
import { useCurrentUser } from '@/features/auth/AuthProvider';

export function DashboardPage() {
  const user = useCurrentUser();
  return <PageHeader title={`Welcome, ${user.name}`} />;
}
