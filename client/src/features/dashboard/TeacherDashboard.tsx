import { Banner, BannerFacts } from '@/components/layout/Banner';
import { EmptyState } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { MySectionsCard, NextClassCard, WeekLoadCard } from './RoutineCards';

/** Answers "which class is next". */
export function TeacherDashboard() {
  const { name, email, teacher } = useCurrentUser();
  if (!teacher) return <EmptyState title="This account has no teacher record">Contact the administrator.</EmptyState>;

  return (
    <>
      <Banner title={name} intro={teacher.department.label}>
        <BannerFacts
          facts={[
            ['Employee ID', teacher.employeeId],
            ['Email', email],
          ]}
        />
      </Banner>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <NextClassCard isLarge />
          <MySectionsCard />
        </div>
        <WeekLoadCard limit={teacher.maxPeriodsPerDay} />
      </div>
    </>
  );
}
