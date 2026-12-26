import { hasBreakAfter, WEEKDAYS, type WeekShape } from '@ums/shared';
import { cx } from '@/lib/cx';

export interface MiniBlock {
  key: string;
  label: string;
  day: number;
  startPeriod: number;
  length: number;
  tone: 'registered' | 'preview' | 'clash';
}

const tones = {
  registered: 'z-10 bg-navy text-white',
  preview: 'z-20 border-2 border-dashed border-royal bg-sky text-royal-dark',
  clash: 'z-20 border-2 border-crimson bg-[#fdeeef]/90 text-crimson-dark',
};

/** A small picture of the week. The course list next to it holds the same facts as text. */
export function MiniWeek({ week, blocks, summary }: { week: WeekShape; blocks: MiniBlock[]; summary: string }) {
  const { workingDays, periods } = week;
  let nextRow = 2;
  const rows = periods.map((_, index) => {
    const row = nextRow;
    nextRow += hasBreakAfter(periods, index) ? 2 : 1;
    return row;
  });
  const sizes = periods.flatMap((_, index) => ['var(--slot)', ...(hasBreakAfter(periods, index) ? ['4px'] : [])]);

  return (
    <div role="img" aria-label={summary}>
      <div
        className="grid gap-1 text-[11px] leading-none [--slot:18px] lg:[--slot:34px]"
        style={{
          gridTemplateColumns: `34px repeat(${workingDays.length}, minmax(0, 1fr))`,
          gridTemplateRows: `18px ${sizes.join(' ')}`,
        }}
      >
        {workingDays.map((day, index) => (
          <span key={day} style={{ gridColumn: index + 2, gridRow: 1 }} className="text-center font-bold text-navy">
            {WEEKDAYS[day]!.slice(0, 3)}
          </span>
        ))}
        {periods.map((period, index) => (
          <span
            key={period.start}
            style={{ gridColumn: 1, gridRow: rows[index] }}
            className="self-center font-semibold tabular-nums"
          >
            {period.start}
          </span>
        ))}
        {workingDays.flatMap((day, column) =>
          periods.map((_, period) => (
            <span
              key={`${day}-${period}`}
              style={{ gridColumn: column + 2, gridRow: rows[period] }}
              className="rounded-md bg-canvas"
            />
          )),
        )}
        {blocks
          .filter((block) => workingDays.includes(block.day) && block.startPeriod + block.length <= periods.length)
          .map((block) => (
            <span
              key={block.key}
              style={{
                gridColumn: workingDays.indexOf(block.day) + 2,
                gridRow: `${rows[block.startPeriod]} / ${rows[block.startPeriod + block.length - 1]! + 1}`,
              }}
              className={cx(
                'flex items-center justify-center overflow-hidden rounded-md px-0.5 text-center font-bold',
                tones[block.tone],
              )}
            >
              {block.label}
            </span>
          ))}
      </div>
    </div>
  );
}
