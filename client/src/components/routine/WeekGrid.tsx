import type { ReactNode } from 'react';
import { hasBreakAfter, WEEKDAYS, type WeekShape } from '@ums/shared';
import { cx } from '@/lib/cx';

export interface WeekItem {
  key: string;
  day: number;
  startPeriod: number;
  length: number;
  content: ReactNode;
}

interface WeekGridProps {
  label: string;
  week: WeekShape;
  items: WeekItem[];
  /** Draws what lies under the classes. Used by the editor for free and blocked slots. */
  renderSlot?: (day: number, period: number) => ReactNode;
  highlightDay?: number;
}

const endOf = (item: WeekItem) => item.startPeriod + item.length;
const overlaps = (a: WeekItem, b: WeekItem) =>
  a.day === b.day && a.startPeriod < endOf(b) && b.startPeriod < endOf(a);

/** The week with one column per working day and one row per period. The break has its own row. */
export function WeekGrid({ label, week, items, renderSlot, highlightDay }: WeekGridProps) {
  const { workingDays, periods } = week;

  // Row 1 holds the day names. Every break pushes the periods after it down by one row.
  let nextRow = 2;
  const rows = periods.map((_, index) => {
    const row = nextRow;
    nextRow += hasBreakAfter(periods, index) ? 2 : 1;
    return row;
  });
  const rowSizes = periods.flatMap((_, index) => [
    'minmax(116px, auto)',
    ...(hasBreakAfter(periods, index) ? ['30px'] : []),
  ]);
  const columnOf = (day: number) => workingDays.indexOf(day) + 2;
  const sorted = items
    .filter((item) => workingDays.includes(item.day) && endOf(item) <= periods.length)
    .sort((a, b) => a.day - b.day || a.startPeriod - b.startPeriod);

  return (
    <div className="overflow-x-auto pb-2" role="region" aria-label={label} tabIndex={0}>
      <div
        className="grid min-w-[880px] gap-1.5"
        style={{
          gridTemplateColumns: `68px repeat(${workingDays.length}, minmax(150px, 1fr))`,
          gridTemplateRows: `auto ${rowSizes.join(' ')}`,
        }}
      >
        {workingDays.map((day) => (
          <h3
            key={day}
            style={{ gridColumn: columnOf(day), gridRow: 1 }}
            className={cx(
              'rounded-control py-2.5 text-center font-bold',
              day === highlightDay ? 'bg-crimson text-white' : 'bg-navy text-white',
            )}
          >
            {WEEKDAYS[day]}
            {day === highlightDay && <span className="sr-only"> (today)</span>}
          </h3>
        ))}

        {periods.map((period, index) => (
          <div
            key={period.start}
            style={{ gridColumn: 1, gridRow: rows[index] }}
            className="sticky left-0 z-20 flex flex-col justify-center rounded-control bg-white pr-1 text-center text-[13px] leading-tight tabular-nums"
          >
            <span className="font-bold text-navy">{period.start}</span>
            <span>{period.end}</span>
          </div>
        ))}

        {periods.map(
          (period, index) =>
            hasBreakAfter(periods, index) && (
              <p
                key={`break-${period.end}`}
                style={{ gridColumn: `1 / span ${workingDays.length + 1}`, gridRow: rows[index]! + 1 }}
                className="flex items-center justify-center rounded-lg bg-canvas text-[13px] font-semibold tabular-nums"
              >
                Break, {period.end} to {periods[index + 1]!.start}
              </p>
            ),
        )}

        {workingDays.flatMap((day) =>
          periods.map((_, period) => (
            <div key={`${day}-${period}`} className="min-w-0" style={{ gridColumn: columnOf(day), gridRow: rows[period] }}>
              {renderSlot?.(day, period) ?? <div className="h-full rounded-control border border-line/70 bg-canvas/50" />}
            </div>
          )),
        )}

        {sorted.map((item) => {
          // Classes at the same time share the width. This happens for sections without a cohort.
          const group = sorted.filter((other) => overlaps(item, other));
          const width = 100 / group.length;
          return (
            <div
              key={item.key}
              className="z-10 min-w-0"
              style={{
                gridColumn: columnOf(item.day),
                gridRow: `${rows[item.startPeriod]} / ${rows[endOf(item) - 1]! + 1}`,
                width: `${width}%`,
                marginLeft: `${group.indexOf(item) * width}%`,
              }}
            >
              {item.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
