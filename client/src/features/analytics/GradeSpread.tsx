import type { AnalyticsDto } from '@ums/shared';
import { cx } from '@/lib/cx';

const BAR_HEIGHT = 150;

/** One column for each grade, with its number of students on top. F is crimson and has its own word below. */
export function GradeSpread({ grades }: Pick<AnalyticsDto, 'grades'>) {
  const most = Math.max(1, ...grades.map((item) => item.count));
  const total = grades.reduce((sum, item) => sum + item.count, 0);
  return (
    <ul aria-label="Students by grade" className="flex items-end gap-1 border-b border-line sm:gap-2.5">
      {grades.map(({ grade, count }) => {
        const percent = total === 0 ? 0 : Math.round((count * 100) / total);
        return (
          <li
            key={grade}
            title={`${grade}: ${count} of ${total} students, ${percent}%`}
            className="flex min-w-0 flex-1 flex-col items-center"
          >
            <span className="text-[13px] font-bold text-navy tabular-nums">
              {count}
              <span className="sr-only"> {count === 1 ? 'student' : 'students'} with</span>
            </span>
            <span
              aria-hidden
              className={cx('mt-1 w-full max-w-7 rounded-t', grade === 'F' ? 'bg-crimson' : 'bg-royal')}
              style={{ height: count === 0 ? 2 : Math.max(4, (count / most) * BAR_HEIGHT) }}
            />
            <span className="py-2 text-[13px] font-semibold tabular-nums">{grade}</span>
          </li>
        );
      })}
    </ul>
  );
}
