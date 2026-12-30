import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { toMinutes, WEEKDAYS, type PersonalRoutineDto, type WeeklyClass } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { DayTimeline } from '@/features/routine/DayTimeline';
import { statusLabels } from '@/features/attendance/attendanceView';
import { useOwnAttendance } from '@/features/attendance/queries';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { usePersonalRoutine } from '@/features/routine/usePersonalRoutine';
import { campusNow, findNextClass, timeUntil } from '@/lib/campusTime';
import { cx } from '@/lib/cx';
import { formatDay } from '@/lib/format';
import { useNow } from '@/lib/useNow';

export const CardLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="link-line text-[13px] font-bold text-royal">
    {children}
  </Link>
);

/** Text on the right of a card title. */
export const CardNote = ({ children }: { children: ReactNode }) => (
  <span className="text-[13px] font-semibold tabular-nums">{children}</span>
);

/** The classes of today, or of the next class day when today has none. */
export function DayCard({ showCohort }: { showCohort?: boolean }) {
  const query = usePersonalRoutine();
  const attendance = useOwnAttendance(useCurrentUser().role === 'student');
  const now = useNow();
  let title = "Today's classes";
  let note: string | null = null;
  let content: ReactNode;

  if (query.isPending) content = <LoadingRows rows={3} />;
  else if (query.isError) content = <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  else if (!query.data.isPublished) {
    content = <EmptyState title="The routine is not published yet">Your classes will appear here once it is.</EmptyState>;
  } else {
    const { semester, week, classes, source } = query.data;
    const next = findNextClass(query.data);
    const today = campusNow(now);
    const isInSemester = semester !== null && today.date >= semester.startDate && today.date <= semester.endDate;
    const todayClasses = isInSemester ? classes.filter((item) => item.day === today.day) : [];
    const shown = todayClasses.length > 0 ? todayClasses : classes.filter((item) => item.day === next?.item.day);

    if (next) note = next.isRunning ? 'Class on now' : `Next class in ${timeUntil(next, week.periods, now)}`;
    if (todayClasses.length === 0 && next) title = `Classes on ${WEEKDAYS[next.item.day]}, ${formatDay(next.date)}`;

    /** The attendance of the student in a class of today. */
    const markOf = (item: WeeklyClass) =>
      attendance.data
        ?.find((course) => course.section.id === item.sectionId)
        ?.classes.find((entry) => entry.date === today.date && entry.startPeriod === item.startPeriod)?.status;
    const statusOf = (item: WeeklyClass) => {
      const mark = todayClasses.length > 0 ? markOf(item) : undefined;
      if (mark) return <Badge tone={statusLabels[mark].tone}>{statusLabels[mark].label}</Badge>;
      if (item.id === next?.item.id) {
        return next.isRunning ? <Badge tone="positive">Now</Badge> : <Badge tone="info">Next</Badge>;
      }
      const end = toMinutes(week.periods[item.startPeriod + item.length - 1]!.end);
      return todayClasses.length > 0 && end <= today.minutes ? <Badge>Finished</Badge> : null;
    };
    content =
      shown.length === 0 ? (
        <EmptyState title={classes.length === 0 ? 'You have no classes this semester' : 'No more classes this semester'} />
      ) : (
        <>
          <DayTimeline
            week={week}
            classes={shown}
            showCohort={showCohort}
            markedId={next?.item.id}
            statusOf={statusOf}
          />
          {source === 'cohort' && (
            <p className="mt-3 text-[13px]">This is the plan of your Batch-Section until you register your courses.</p>
          )}
        </>
      );
  }

  return (
    <Card labelledBy="day-title">
      <CardTitle id="day-title" action={note && <CardNote>{note}</CardNote>}>
        {title}
      </CardTitle>
      <div className="mt-4">{content}</div>
    </Card>
  );
}

/** The number of classes on each working day, as five small columns. */
export function WeekCard() {
  const query = usePersonalRoutine();

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={2} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { week, classes, isPublished } = query.data;
    if (!isPublished) return <EmptyState title="The routine is not published yet" />;
    const counts = week.workingDays.map((day) => classes.filter((item) => item.day === day).length);
    const most = Math.max(1, ...counts);
    const today = campusNow().day;
    return (
      <ul className="flex gap-1">
        {week.workingDays.map((day, index) => {
          const count = counts[index]!;
          return (
            <li key={day} className={cx('flex-1 rounded-control py-2.5 text-center', day === today && 'bg-[#eef3ff]')}>
              <span aria-hidden className="mx-auto flex h-14 w-[9px] items-end overflow-hidden rounded-[5px] bg-[#e8ecf5]">
                <span className="w-full rounded-[5px] bg-royal" style={{ height: `${(count / most) * 100}%` }} />
              </span>
              <span className="mt-2 block text-xl leading-tight font-extrabold text-navy tabular-nums">
                {count}
                <span className="sr-only"> {count === 1 ? 'class' : 'classes'} on</span>
              </span>
              <span className="block text-[13px] font-semibold">
                {WEEKDAYS[day]!.slice(0, 3)}
                <span className="sr-only">
                  {WEEKDAYS[day]!.slice(3)}
                  {day === today && ', today'}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <Card labelledBy="week-title">
      <CardTitle id="week-title" action={<CardLink to="/app/routine">See my week</CardLink>}>
        Classes per day
      </CardTitle>
      <div className="mt-4">{renderContent()}</div>
    </Card>
  );
}

/** Periods on each working day against the daily limit of the teacher. */
export function WeekLoad({ week, classes, limit }: Pick<PersonalRoutineDto, 'week' | 'classes'> & { limit: number }) {
  return (
    <dl className="space-y-[15px]">
      {week.workingDays.map((day) => {
        const dayClasses = classes.filter((item) => item.day === day);
        const load = dayClasses.reduce((sum, item) => sum + item.length, 0);
        return (
          <div key={day}>
            <div className="flex justify-between gap-3 text-sm font-semibold text-navy">
              <dt>{WEEKDAYS[day]}</dt>
              <dd className="tabular-nums">
                {dayClasses.length} {dayClasses.length === 1 ? 'class' : 'classes'}, {load} of {limit} periods
              </dd>
            </div>
            <ProgressBar value={load} max={limit} tone={load > limit ? 'problem' : 'royal'} className="mt-[7px]" />
          </div>
        );
      })}
    </dl>
  );
}
