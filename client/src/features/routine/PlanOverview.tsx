import { Lock } from 'lucide-react';
import { WEEKDAYS, type BoardEntry, type RoutineBoardDto } from '@ums/shared';
import { cx } from '@/lib/cx';

interface PlanOverviewProps {
  board: Pick<RoutineBoardDto, 'week' | 'sections' | 'rooms'>;
  entries: BoardEntry[];
}

/** The whole plan at once: one row per cohort and one small column per period of the week. */
export function PlanOverview({ board, entries }: PlanOverviewProps) {
  const { week, sections, rooms } = board;
  const sectionById = new Map(sections.map((section) => [section.id, section]));
  const roomName = new Map(rooms.map((room) => [room.id, room.name]));
  const cohorts = new Map(sections.map(({ cohort }) => [cohort?.id ?? '', cohort?.label ?? 'All Batch-Sections']));
  const rows = [...cohorts].sort(([, a], [, b]) => a.localeCompare(b, 'en', { numeric: true }));
  const { periods, workingDays } = week;
  // The name of the row for all Batch-Sections is longer than a label such as CSE-59-A.
  const nameWidth = cohorts.has('') ? 134 : 104;
  const columnOf = (day: number, period: number) => workingDays.indexOf(day) * periods.length + period + 2;

  return (
    <div className="overflow-x-auto pb-2" role="region" aria-label="The new plan" tabIndex={0}>
      <div
        className="grid gap-px overflow-clip rounded-[14px] border border-line bg-line"
        style={{
          minWidth: nameWidth + 6 + workingDays.length * periods.length * 46,
          gridTemplateColumns: `${nameWidth}px repeat(${workingDays.length * periods.length}, minmax(44px, 1fr))`,
        }}
      >
        <span aria-hidden className="sticky left-0 z-20 row-span-2 bg-navy" />
        {workingDays.map((day) => (
          <h3
            key={day}
            style={{ gridColumn: `${columnOf(day, 0)} / span ${periods.length}`, gridRow: 1 }}
            className="bg-navy py-2.5 text-center text-sm font-bold text-white"
          >
            {WEEKDAYS[day]}
          </h3>
        ))}
        {workingDays.flatMap((day) =>
          periods.map((period, index) => (
            <span
              key={`${day}-${period.start}`}
              style={{ gridColumn: columnOf(day, index), gridRow: 2 }}
              className="bg-canvas py-1.5 text-center text-[11px] font-semibold tabular-nums"
            >
              {period.start}
            </span>
          )),
        )}
        {rows.map(([cohortId, label], row) => {
          const inRow = entries.filter((entry) => (sectionById.get(entry.sectionId)?.cohort?.id ?? '') === cohortId);
          const gridRow = row + 3;
          return (
            <div key={cohortId} className="contents">
              <p
                style={{ gridColumn: 1, gridRow }}
                className="sticky left-0 z-20 flex items-center bg-white px-3 text-[13px] font-extrabold text-navy"
              >
                {cohortId ? (
                  label
                ) : (
                  <span>
                    All <span className="whitespace-nowrap">Batch-Sections</span>
                  </span>
                )}
              </p>
              {workingDays.flatMap((day) =>
                periods.map((_, period) => (
                  <span
                    key={`${day}-${period}`}
                    aria-hidden
                    style={{ gridColumn: columnOf(day, period), gridRow }}
                    className={cx('min-h-[62px] bg-white', period === 0 && 'border-l-2 border-[#d3daea]')}
                  />
                )),
              )}
              {inRow.map((entry) => {
                const section = sectionById.get(entry.sectionId)!;
                const isLab = section.meetings[entry.meetingIndex]?.kind === 'lab';
                const [prefix, rest] = section.name.split('-');
                return (
                  <div
                    // A new place gives a new key, so the class pops up there.
                    key={`${entry.id}-${entry.day}-${entry.startPeriod}`}
                    title={`${section.name}, ${section.courseTitle}, ${section.teacher.name}, ${roomName.get(entry.roomId) ?? ''}`}
                    style={{ gridColumn: `${columnOf(entry.day, entry.startPeriod)} / span ${entry.length}`, gridRow }}
                    className="z-10 flex min-w-0 p-0.5"
                  >
                    <span
                      className={cx(
                        'flex w-full animate-pop flex-col items-center justify-center overflow-hidden rounded-lg text-center text-[11px] leading-tight font-bold',
                        isLab ? 'bg-navy text-white' : 'bg-sky text-navy',
                      )}
                    >
                      {entry.isLocked && <Lock size={11} className="mb-0.5" aria-label="Locked" />}
                      <span>{rest ? prefix : ''}</span>
                      <span className="whitespace-nowrap">{rest ?? prefix}</span>
                      {isLab && <span className="font-semibold">lab</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
