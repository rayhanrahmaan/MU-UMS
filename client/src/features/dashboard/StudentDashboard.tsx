import { EmptyState } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { StudentDayCard } from './RoutineCards';

export function StudentDashboard() {
  const user = useCurrentUser();
  const { student } = user;
  if (!student) return <EmptyState title="This account has no student record">Contact the administrator.</EmptyState>;

  return (
    <>
      <section aria-label="Student ID" className="relative overflow-hidden rounded-card bg-navy p-6 text-white md:p-8">
        <div aria-hidden className="absolute inset-0 hidden md:block">
          <div className="band inset-y-0 -right-10 w-32 bg-crimson" />
          <div className="band inset-y-0 right-24 w-4 bg-white/25" />
        </div>
        <div className="relative md:pr-56">
          <h1 className="text-2xl leading-tight font-extrabold md:text-[32px]">{student.name}</h1>
          <p className="mt-2 text-xl font-bold tabular-nums">{student.studentId}</p>
          <p className="mt-4 text-white/85">
            {student.program.label}
            <br />
            Cohort {student.cohort.label}
          </p>
        </div>
      </section>
      <StudentDayCard />
    </>
  );
}
