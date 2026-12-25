import { hasBreakAfter, type WeeklyClass, type WeekShape } from '@ums/shared';
import { cx } from '@/lib/cx';

/** The classes of one day from top to bottom, with the free time between them. */
export function DayTimeline({ week, classes }: { week: WeekShape; classes: WeeklyClass[] }) {
  const sorted = [...classes].sort((a, b) => a.startPeriod - b.startPeriod);
  return (
    <ol className="space-y-3">
      {sorted.map((item, index) => {
        const next = sorted[index + 1];
        const last = item.startPeriod + item.length - 1;
        const isFreeAfter = next && (next.startPeriod > last + 1 || hasBreakAfter(week.periods, last));
        return (
          <li key={item.id}>
            <div className="flex gap-4">
              <p className="w-14 shrink-0 pt-3 text-right text-sm leading-tight tabular-nums">
                <span className="block font-bold text-navy">{week.periods[item.startPeriod]!.start}</span>
                {week.periods[last]!.end}
              </p>
              <div
                className={cx(
                  'min-w-0 flex-1 rounded-control border border-line border-l-[6px] bg-white px-4 py-3',
                  item.kind === 'lab' ? 'border-l-navy' : 'border-l-royal',
                )}
              >
                <p className="font-bold text-navy">{item.courseTitle}</p>
                <p className="text-sm">
                  {item.name}
                  {item.kind === 'lab' && ', lab'}
                </p>
                <p className="mt-1 text-sm font-semibold text-navy">
                  {item.room}, {item.teacher}
                </p>
              </div>
            </div>
            {isFreeAfter && (
              <p className="mt-3 pl-[72px] text-[13px] font-semibold tabular-nums">
                Free from {week.periods[last]!.end} to {week.periods[next.startPeriod]!.start}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
