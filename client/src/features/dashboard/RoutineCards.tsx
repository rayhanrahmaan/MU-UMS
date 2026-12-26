import type { ReactNode } from 'react';
import { Clock, MapPin, UserRound, Users } from 'lucide-react';
import { Link } from 'react-router';
import { WEEKDAYS, type PersonalRoutineDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { DayTimeline } from '@/features/routine/DayTimeline';
import { usePersonalRoutine } from '@/features/routine/usePersonalRoutine';
import { campusNow, findNextClass, timeUntil, type UpcomingClass } from '@/lib/campusTime';
import { formatDay } from '@/lib/format';
import { useNow } from '@/lib/useNow';

export const CardLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="link-line text-sm font-bold text-royal">
    {children}
  </Link>
);

function whenText({ date, item, isToday }: UpcomingClass): string {
  return isToday ? 'Today' : `${WEEKDAYS[item.day]}, ${formatDay(date)}`;
}

function usePlan(render: (routine: PersonalRoutineDto) => ReactNode) {
  const query = usePersonalRoutine();
  if (query.isPending) return <LoadingRows rows={2} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data.isPublished) {
    return <EmptyState title="The routine is not published yet">Your classes will appear here once it is.</EmptyState>;
  }
  return render(query.data);
}

/** Student: the classes of today, or the next class day when today is free. */
export function StudentDayCard() {
  const content = usePlan((routine) => {
    const next = findNextClass(routine);
    if (!next) return <EmptyState title="No more classes this semester" />;
    const today = campusNow();
    const hasStarted = today.date >= routine.semester!.startDate;
    const todayClasses = hasStarted ? routine.classes.filter((item) => item.day === today.day) : [];
    const isTodayBusy = next.isToday || todayClasses.length > 0;
    return (
      <>
        <p className="mb-4 font-semibold">
          {isTodayBusy ? formatDay(today.date) : `No classes today. Next: ${whenText(next)}`}
        </p>
        <DayTimeline
          week={routine.week}
          classes={isTodayBusy ? todayClasses : routine.classes.filter((item) => item.day === next.item.day)}
        />
      </>
    );
  });
  return (
    <Card labelledBy="day-title">
      <CardTitle id="day-title" action={<CardLink to="/app/routine">See my week</CardLink>}>
        Today
      </CardTitle>
      <div className="mt-5">{content}</div>
    </Card>
  );
}

/** The class that is on now or comes next, with a countdown. The teacher version is larger. */
export function NextClassCard({ isLarge }: { isLarge?: boolean }) {
  const now = useNow();
  const content = usePlan((routine) => {
    const next = findNextClass(routine);
    if (!next) return <EmptyState title="No more classes this semester" />;
    const { item, isRunning } = next;
    const { periods } = routine.week;
    const facts = [
      { icon: Clock, text: `${periods[item.startPeriod]!.start} to ${periods[item.startPeriod + item.length - 1]!.end}` },
      { icon: MapPin, text: item.room },
      isLarge ? { icon: Users, text: item.cohort ?? 'All cohorts' } : { icon: UserRound, text: item.teacher },
    ];
    return (
      <>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {isRunning ? (
            <Badge tone="positive">Running now</Badge>
          ) : (
            <Badge tone="info">Starts in {timeUntil(next, periods, now)}</Badge>
          )}
          <span className="text-sm font-semibold">{whenText(next)}</span>
        </div>
        <p className={isLarge ? 'mt-4 text-3xl leading-tight font-extrabold text-navy' : 'mt-3 text-xl leading-tight font-extrabold text-navy'}>
          {item.name}
        </p>
        <p className="mt-1">
          {item.courseTitle}
          {item.kind === 'lab' && ', lab'}
        </p>
        <ul className={isLarge ? 'mt-5 flex flex-wrap gap-x-7 gap-y-2.5' : 'mt-4 space-y-2'}>
          {facts.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2.5 font-semibold text-navy tabular-nums">
              <Icon size={18} className="shrink-0 text-royal" aria-hidden /> {text}
            </li>
          ))}
        </ul>
      </>
    );
  });
  return (
    <Card labelledBy="next-title">
      <CardTitle id="next-title" action={isLarge && <CardLink to="/app/routine">See my week</CardLink>}>
        Next class
      </CardTitle>
      <div className="mt-5">{content}</div>
    </Card>
  );
}

/** Teacher: periods on each working day, against the daily limit. */
export function WeekLoadCard({ limit }: { limit: number }) {
  const content = usePlan(({ week, classes }) => {
    const total = classes.reduce((sum, item) => sum + item.length, 0);
    return (
      <>
        <p className="mb-5">
          <strong className="text-2xl font-extrabold text-navy tabular-nums">{total}</strong> periods a week
        </p>
        <WeekLoad week={week} classes={classes} limit={limit} />
      </>
    );
  });
  return (
    <Card labelledBy="load-title">
      <CardTitle id="load-title">Teaching load</CardTitle>
      <div className="mt-5">{content}</div>
    </Card>
  );
}

export function WeekLoad({ week, classes, limit }: Pick<PersonalRoutineDto, 'week' | 'classes'> & { limit: number }) {
  return (
    <dl className="space-y-3.5">
      {week.workingDays.map((day) => {
        const load = classes.filter((item) => item.day === day).reduce((sum, item) => sum + item.length, 0);
        return (
          <div key={day}>
            <div className="flex justify-between gap-3 text-sm">
              <dt className="font-semibold text-navy">{WEEKDAYS[day]}</dt>
              <dd className="tabular-nums">
                {load} of {limit} periods{load >= limit && limit > 0 && ', full'}
              </dd>
            </div>
            <ProgressBar value={load} max={limit} tone={load >= limit ? 'caution' : 'royal'} className="mt-1.5" />
          </div>
        );
      })}
    </dl>
  );
}

/** Teacher: one row per section, taken from the live routine. */
export function MySectionsCard() {
  const content = usePlan(({ classes }) => {
    const sections = new Map<string, PersonalRoutineDto['classes']>();
    for (const item of classes) sections.set(item.sectionId, [...(sections.get(item.sectionId) ?? []), item]);
    if (sections.size === 0) return <EmptyState title="You have no classes this semester" />;
    return (
      <ul className="divide-y divide-line">
        {[...sections].map(([id, items]) => {
          const first = items[0]!;
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-bold text-navy">{first.name}</p>
                <p className="text-sm">{first.courseTitle}</p>
              </div>
              <Badge tone="info">{first.cohort ?? 'All cohorts'}</Badge>
              <p className="text-sm font-semibold text-navy sm:w-52 sm:text-right">
                {items.map((item) => WEEKDAYS[item.day]!.slice(0, 3)).join(', ')} in{' '}
                {[...new Set(items.map((item) => item.room))].join(', ')}
              </p>
            </li>
          );
        })}
      </ul>
    );
  });
  return (
    <Card labelledBy="sections-title">
      <CardTitle id="sections-title">My sections</CardTitle>
      <div className="mt-5">{content}</div>
    </Card>
  );
}
