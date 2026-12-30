import { Ban, CircleCheck, Info } from 'lucide-react';
import {
  describeTime,
  type RegistrationCourse,
  type RegistrationSection,
  type WeekShape,
} from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cx } from '@/lib/cx';

interface CourseItemProps {
  course: RegistrationCourse;
  week: WeekShape;
  hasTimes: boolean;
  canChange: boolean;
  /** The section that is being saved. */
  busyId: string | null;
  onPreview: (section: RegistrationSection | null) => void;
  onAdd: (section: RegistrationSection) => void;
  onDrop: (section: RegistrationSection) => void;
}

function seatsText({ seatsLeft, capacity }: RegistrationSection): string {
  if (seatsLeft === 0) return `Full, ${capacity} seats`;
  return `${seatsLeft} of ${capacity} seats left`;
}

export function CourseItem(props: CourseItemProps) {
  const { course, week, hasTimes, canChange, busyId, onPreview, onAdd, onDrop } = props;
  const isRegistered = course.sections.some((section) => section.isRegistered);

  return (
    <li className={cx('rounded-card shadow-soft', isRegistered ? 'bg-sky' : 'bg-white')}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-base font-bold text-navy">
            {course.label} {course.title}
          </h2>
          <p className="mt-0.5 text-sm">
            {course.prerequisites.length === 0
              ? 'No prerequisites'
              : `Needs ${course.prerequisites
                  .map((item) => `${item.label} (${item.isPassed ? 'passed' : 'not passed'})`)
                  .join(', ')}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {course.isRetake && <Badge>Passed before</Badge>}
          {isRegistered && <Badge tone="positive">Registered</Badge>}
          <Badge tone="info">{course.credits} credits</Badge>
        </div>
      </div>

      <ul className="divide-y divide-navy/8 border-t border-navy/8">
        {course.sections.map((section) => {
          const { id, block } = section;
          return (
            <li
              key={id}
              onMouseEnter={() => onPreview(section)}
              onMouseLeave={() => onPreview(null)}
              onFocus={() => onPreview(section)}
              onBlur={() => onPreview(null)}
              className="flex flex-col gap-3 px-5 py-4 transition last:rounded-b-card hover:bg-sky/50 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-navy">
                  Section {section.label}
                  <span className="font-medium text-slate">, {section.teacher}</span>
                </p>
                <p className="mt-0.5 text-sm tabular-nums">
                  {section.slots.length > 0
                    ? section.slots
                        .map((slot) => `${describeTime(week, slot.day, slot.startPeriod, slot.length)} in ${slot.room}`)
                        .join('; ')
                    : hasTimes
                      ? 'This section has no class times yet'
                      : 'Times appear when the routine is published'}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm">
                  <span className={cx('font-semibold tabular-nums', section.seatsLeft === 0 ? 'text-crimson-dark' : 'text-navy')}>
                    {seatsText(section)}
                  </span>
                  <span>
                    {section.isOwnCohort
                      ? 'Your Batch-Section'
                      : section.cohort
                        ? `Batch-Section ${section.cohort}`
                        : 'Open to all Batch-Sections'}
                  </span>
                </p>
                {block && block.code !== 'WINDOW_CLOSED' && (
                  <p
                    className={cx(
                      'mt-2.5 flex w-fit items-start gap-2 rounded-control px-3 py-2 text-sm font-semibold',
                      block.code === 'ALREADY_REGISTERED' ? 'bg-royal/8 text-royal-dark' : 'bg-crimson/8 text-crimson-dark',
                    )}
                  >
                    {block.code === 'ALREADY_REGISTERED' ? (
                      <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
                    ) : (
                      <Ban size={16} className="mt-0.5 shrink-0" aria-hidden />
                    )}
                    {block.message}
                  </p>
                )}
              </div>
              {canChange && (
                <div className="shrink-0 sm:w-32 sm:text-right">
                  {section.isRegistered ? (
                    <Button variant="danger" isLoading={busyId === id} disabled={busyId !== null} onClick={() => onDrop(section)}>
                      Drop
                      <span className="sr-only">
                        {course.label} {section.label}
                      </span>
                    </Button>
                  ) : (
                    !block && (
                      <Button variant="soft" isLoading={busyId === id} disabled={busyId !== null} onClick={() => onAdd(section)}>
                        Add
                        <span className="sr-only">
                          {course.label} {section.label}
                        </span>
                      </Button>
                    )
                  )}
                </div>
              )}
              {!canChange && section.isRegistered && (
                <CircleCheck size={22} className="shrink-0 text-positive" aria-label="Registered" />
              )}
            </li>
          );
        })}
      </ul>
    </li>
  );
}
