import { PageHeader } from '@/components/ui/Heading';
import { EmptyState } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { TeacherNextClassCard } from './RoutineCards';

export function TeacherDashboard() {
  const { name, email, teacher } = useCurrentUser();
  if (!teacher) return <EmptyState title="This account has no teacher record">Contact the administrator.</EmptyState>;

  const details = [
    ['Employee ID', teacher.employeeId],
    ['Department', teacher.department.label],
    ['Email', email],
    ['Most periods per day', teacher.maxPeriodsPerDay],
  ];
  return (
    <>
      <PageHeader title={name} />
      <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <TeacherNextClassCard />
        <dl className="divide-y divide-line self-start border-y border-line">
          {details.map(([label, value]) => (
            <div key={label} className="py-3">
              <dt className="text-[13px]">{label}</dt>
              <dd className="font-bold break-words text-navy tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
