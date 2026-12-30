import type { ReactNode } from 'react';
import { hasBreakAfter, type WeeklyClass, type WeekShape } from '@ums/shared';
import { Row, RowList } from '@/components/ui/Row';

interface DayTimelineProps {
  week: WeekShape;
  classes: WeeklyClass[];
  /** Teachers see the cohort instead of their own name. */
  showCohort?: boolean;
  /** Adds the free time between two classes. */
  showBreaks?: boolean;
  /** The class that is on now or next. */
  markedId?: string;
  statusOf?: (item: WeeklyClass) => ReactNode;
}

/** The classes of one day as plain rows, from the first to the last. */
export function DayTimeline({ week, classes, showCohort, showBreaks, markedId, statusOf }: DayTimelineProps) {
  const sorted = [...classes].sort((a, b) => a.startPeriod - b.startPeriod);
  return (
    <RowList>
      {sorted.flatMap((item, index) => {
        const next = sorted[index + 1];
        const last = item.startPeriod + item.length - 1;
        const end = week.periods[last]!.end;
        const isFreeAfter = showBreaks && next && (next.startPeriod > last + 1 || hasBreakAfter(week.periods, last));
        const row = (
          <Row
            key={item.id}
            time={week.periods[item.startPeriod]!.start}
            title={item.courseTitle}
            detail={`${item.name}${item.kind === 'lab' ? ', lab' : ''}, ${item.room}, ${
              showCohort ? (item.cohort ?? 'all Batch-Sections') : item.teacher
            }, until ${end}`}
            isMarked={item.id === markedId}
            end={statusOf?.(item)}
          />
        );
        if (!isFreeAfter) return [row];
        return [
          row,
          <li key={`${item.id}-free`} className="px-3 py-2 pl-[78px] text-[13px] tabular-nums">
            Free until {week.periods[next.startPeriod]!.start}
          </li>,
        ];
      })}
    </RowList>
  );
}
