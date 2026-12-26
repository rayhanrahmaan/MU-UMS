import { Banner, BannerFacts } from '@/components/layout/Banner';
import { roleLabels } from '@/components/layout/navigation';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { formatDay } from '@/lib/format';
import { windowLabels, windowOf } from '@/lib/registrationWindow';
import { useActiveSemester } from '@/lib/semester';
import { SemesterMeter } from './SemesterMeter';

export function StaffDashboard() {
  const { name, email, role } = useCurrentUser();
  const semester = useActiveSemester();

  function renderSemester() {
    if (semester.isPending) return <LoadingRows rows={2} />;
    if (semester.isError) return <ErrorState error={semester.error} onRetry={() => void semester.refetch()} />;
    if (!semester.data) return <EmptyState title="No semester is active" />;
    const { startDate, endDate } = semester.data;
    const state = windowLabels[windowOf(semester.data)];
    const rows = [
      ['First day', formatDay(startDate)],
      ['Last day', formatDay(endDate)],
    ];
    return (
      <>
        <SemesterMeter semester={semester.data} />
        <dl className="mt-5 divide-y divide-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt>{label}</dt>
              <dd className="font-bold text-navy tabular-nums">{value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 pt-3">
            <dt>Course registration</dt>
            <dd>
              <Badge tone={state.tone}>{state.label}</Badge>
            </dd>
          </div>
        </dl>
      </>
    );
  }

  return (
    <>
      <Banner title={name} intro={roleLabels[role]}>
        <BannerFacts facts={[['Email', email]]} />
      </Banner>
      <Card labelledBy="semester-title" className="max-w-2xl">
        <CardTitle id="semester-title">{semester.data?.name ?? 'Semester'}</CardTitle>
        <div className="mt-5">{renderSemester()}</div>
      </Card>
    </>
  );
}
