import { Check } from 'lucide-react';
import { RESULT_STATUSES, type ResultStatus } from '@ums/shared';
import { Badge, type Tone } from '@/components/ui/Badge';
import { cx } from '@/lib/cx';

export const resultLabels: Record<ResultStatus, { label: string; tone: Tone; meaning: string }> = {
  draft: { label: 'Draft', tone: 'neutral', meaning: 'The teacher enters marks. Students see nothing.' },
  submitted: { label: 'Submitted', tone: 'caution', meaning: 'Waits for approval by the admin. Marks cannot change.' },
  approved: { label: 'Approved', tone: 'info', meaning: 'Checked by the admin. Students do not see it yet.' },
  published: { label: 'Published', tone: 'positive', meaning: 'Students see their results.' },
};

export const ResultBadge = ({ status }: { status: ResultStatus }) => (
  <Badge tone={resultLabels[status].tone}>{resultLabels[status].label}</Badge>
);

/** The four steps of the results with the current one marked, and what it means. */
export function ResultSteps({ status }: { status: ResultStatus }) {
  const position = RESULT_STATUSES.indexOf(status);
  return (
    <div>
      <ol aria-label="Status of the results" className="flex flex-wrap gap-x-7 gap-y-3">
        {RESULT_STATUSES.map((item, index) => {
          const isCurrent = index === position;
          // The last step is also done once it is reached.
          const isDone = index < position || status === 'published';
          return (
            <li
              key={item}
              aria-current={isCurrent ? 'step' : undefined}
              className={cx('flex items-center gap-2.5', isCurrent || isDone ? 'font-bold text-navy' : 'font-semibold')}
            >
              <span
                aria-hidden
                className={cx(
                  'grid size-7 place-items-center rounded-full text-[13px] font-bold tabular-nums',
                  isDone ? 'bg-positive text-white' : isCurrent ? 'bg-navy text-white' : 'bg-canvas text-slate',
                )}
              >
                {isDone ? <Check size={16} strokeWidth={3} /> : index + 1}
              </span>
              {resultLabels[item].label}
              {isDone && !isCurrent && <span className="sr-only">, done</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px]">{resultLabels[status].meaning}</p>
    </div>
  );
}
