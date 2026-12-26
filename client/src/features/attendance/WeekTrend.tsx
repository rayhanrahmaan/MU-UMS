import type { AttendanceWeek } from '@ums/shared';
import { EmptyState } from '@/components/ui/States';
import { TrendChart } from '@/features/dashboard/TrendChart';
import { formatShortDay } from '@/lib/format';

/** Average attendance of each week. A week is named after its Sunday. */
export function WeekTrend({ weeks }: { weeks: AttendanceWeek[] }) {
  if (weeks.length === 0) return <EmptyState title="No attendance yet">The chart starts with the first closed class.</EmptyState>;
  return (
    <>
      <TrendChart
        points={weeks.map(({ start, percent }) => ({ label: formatShortDay(start), value: percent }))}
        max={100}
        format={(value) => `${value}%`}
        summary={`Average attendance by week: ${weeks.map((week) => `${formatShortDay(week.start)} ${week.percent}%`).join(', ')}`}
      />
      <p className="text-[13px]">Each point is the week that starts on that Sunday.</p>
    </>
  );
}
