import { useCurrentUser } from '@/features/auth/AuthProvider';
import { AdminResultsPage } from './AdminResultsPage';
import { StudentResultsPage } from './StudentResultsPage';

export function ResultsPage() {
  return useCurrentUser().role === 'admin' ? <AdminResultsPage /> : <StudentResultsPage />;
}
