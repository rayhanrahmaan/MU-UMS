import { useState } from 'react';
import { WEEKDAYS } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/Heading';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { campusNow } from '@/lib/campusTime';
import { DayTimeline } from './DayTimeline';
import { usePersonalRoutine } from './usePersonalRoutine';

/** A student looks at one day at a time, so the page opens on today. */
export function StudentRoutinePage() {
  const query = usePersonalRoutine();
  const [chosenDay, setChosenDay] = useState<number | null>(null);

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semester, isPublished, source, week, classes } = query.data;
    if (!semester) return <EmptyState title="No semester is active" />;
    if (!isPublished) {
      return <EmptyState title="The routine is not published yet">Your classes will appear here once it is.</EmptyState>;
    }
    if (classes.length === 0) return <EmptyState title="You have no classes this semester" />;

    const today = campusNow().day;
    const day = chosenDay ?? (week.workingDays.includes(today) ? today : week.workingDays[0]!);
    const dayClasses = classes.filter((item) => item.day === day);
    return (
      <>
        {source === 'cohort' && (
          <p className="mb-5 rounded-control bg-sky px-4 py-3 font-semibold text-navy">
            This is the plan of your Batch-Section. After you register, you see your own courses here.
          </p>
        )}
        <SegmentedControl
          label="Day"
          value={String(day)}
          options={week.workingDays.map((item) => ({
            value: String(item),
            label: `${WEEKDAYS[item]!.slice(0, 3)} (${classes.filter((entry) => entry.day === item).length})`,
          }))}
          onChange={(value) => setChosenDay(Number(value))}
        />
        <h2 className="mt-7 mb-4 text-xl font-bold text-navy">
          {WEEKDAYS[day]}
          {day === today && <span className="text-base font-semibold text-slate">, today</span>}
        </h2>
        {dayClasses.length === 0 ? (
          <EmptyState title={`No classes on ${WEEKDAYS[day]}`} />
        ) : (
          <DayTimeline week={week} classes={dayClasses} showBreaks />
        )}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="My routine" description={query.data?.semester?.name} />
      <Card>{renderContent()}</Card>
    </div>
  );
}
