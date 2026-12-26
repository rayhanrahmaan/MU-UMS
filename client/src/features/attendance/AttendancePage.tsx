import { useCurrentUser } from '@/features/auth/AuthProvider';
import { StudentAttendancePage } from './StudentAttendancePage';
import { TeacherAttendancePage } from './TeacherAttendancePage';

export function AttendancePage() {
  return useCurrentUser().role === 'teacher' ? <TeacherAttendancePage /> : <StudentAttendancePage />;
}
