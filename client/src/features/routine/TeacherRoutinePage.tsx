import { WEEKDAYS, type WeeklyClass } from '@ums/shared';
import { WeekGrid } from '@/components/routine/WeekGrid';
import { Card } from '@/components/ui/Card';
import { PageHeader, SectionHeading } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { campusNow } from '@/lib/campusTime';
import { cx } from '@/lib/cx';
import { usePersonalRoutine } from './usePersonalRoutine';

const TeacherClass = ({ item }: { item: WeeklyClass }) => (
  <div
    className={cx(
      'h-full rounded-control border border-line border-l-[6px] bg-white px-3 py-2.5 shadow-card',
      item.kind === 'lab' ? 'border-l-navy' : 'border-l-royal',
    )}
  >
    <p className="font-extrabold text-navy">{item.name}</p>
    <p className="mt-0.5 line-clamp-2 text-[13px] leading-tight">{item.courseTitle}</p>
    <p className="mt-1.5 text-[13px] font-semibold text-navy">
      {item.room}
      {item.kind === 'lab' && ', lab'}
    </p>
    <p className="text-[13px]">{item.cohort ?? 'All cohorts'}</p>
  </div>
);

/** A teacher plans the whole week, so the page shows the full grid and the load of each day. */
export function TeacherRoutinePage() {
  const query = usePersonalRoutine();
  const limit = useCurrentUser().teacher?.maxPeriodsPerDay ?? 0;

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semester, isPublished, week, classes } = query.data;
    if (!semester) return <EmptyState title="No semester is active" />;
    if (!isPublished) {
      return <EmptyState title="The routine is not published yet">Your classes will appear here once it is.</EmptyState>;
    }
    if (classes.length === 0) return <EmptyState title="You have no classes this semester" />;

    const loadOf = (day: number) =>
      classes.filter((item) => item.day === day).reduce((sum, item) => sum + item.length, 0);
    return (
      <>
        <WeekGrid
          label="My weekly routine"
          week={week}
          highlightDay={campusNow().day}
          items={classes.map((item) => ({ ...item, key: item.id, content: <TeacherClass item={item} /> }))}
        />
        <SectionHeading className="mt-8">Teaching load</SectionHeading>
        <dl className="mt-5 grid gap-x-10 gap-y-3 md:grid-cols-2">
          {week.workingDays.map((day) => {
            const load = loadOf(day);
            return (
              <div key={day} className="flex items-center gap-4">
                <dt className="w-24 shrink-0 font-semibold text-navy">{WEEKDAYS[day]}</dt>
                <dd className="flex flex-1 items-center gap-3 tabular-nums">
                  <span aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span
                      className="block h-full rounded-full bg-royal"
                      style={{ width: `${Math.min(100, (load / Math.max(1, limit)) * 100)}%` }}
                    />
                  </span>
                  <span className="w-24 text-right text-sm">
                    {load} of {limit} periods
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </>
    );
  }

  return (
    <>
      <PageHeader title="My weekly routine" description={query.data?.semester?.name} />
      <Card>{renderContent()}</Card>
    </>
  );
}
