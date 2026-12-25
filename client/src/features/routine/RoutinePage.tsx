import { useCurrentUser } from '@/features/auth/AuthProvider';
import { AdminRoutinePage } from './AdminRoutinePage';
import { StudentRoutinePage } from './StudentRoutinePage';
import { TeacherRoutinePage } from './TeacherRoutinePage';

export function RoutinePage() {
  const { role } = useCurrentUser();
  if (role === 'admin') return <AdminRoutinePage />;
  return role === 'teacher' ? <TeacherRoutinePage /> : <StudentRoutinePage />;
}
