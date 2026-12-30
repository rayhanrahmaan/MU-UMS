import type { WeeklyClass } from '@ums/shared';
import { WeekGrid } from '@/components/routine/WeekGrid';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { campusNow } from '@/lib/campusTime';
import { cx } from '@/lib/cx';
import { WeekLoad } from '@/features/dashboard/RoutineCards';
import { usePersonalRoutine } from './usePersonalRoutine';

const TeacherClass = ({ item }: { item: WeeklyClass }) => (
  <div
    className={cx(
      'h-full rounded-control border-l-[6px] bg-[#f3f6ff] px-3 py-2.5',
      item.kind === 'lab' ? 'border-l-navy' : 'border-l-royal',
    )}
  >
    <p className="font-extrabold text-navy">{item.name}</p>
    <p className="mt-0.5 line-clamp-2 text-[13px] leading-tight">{item.courseTitle}</p>
    <p className="mt-1.5 text-[13px] font-semibold text-navy">
      {item.room}
      {item.kind === 'lab' && ', lab'}
    </p>
    <p className="text-[13px]">
      {item.cohort ?? (
        <>
          All <span className="whitespace-nowrap">Batch-Sections</span>
        </>
      )}
    </p>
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

    return (
      <WeekGrid
        label="My weekly routine"
        week={week}
        highlightDay={campusNow().day}
        items={classes.map((item) => ({ ...item, key: item.id, content: <TeacherClass item={item} /> }))}
      />
    );
  }

  return (
    <>
      <PageHeader title="My weekly routine" description={query.data?.semester?.name} />
      <Card>{renderContent()}</Card>
      {query.data && query.data.classes.length > 0 && (
        <Card labelledBy="week-load" className="mt-6 max-w-2xl">
          <CardTitle id="week-load">Teaching load</CardTitle>
          <div className="mt-5">
            <WeekLoad week={query.data.week} classes={query.data.classes} limit={limit} />
          </div>
        </Card>
      )}
    </>
  );
}
