import { Link } from 'react-router';
import { Clock, MapPin, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { WEEKDAYS, type PersonalRoutineDto } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { DayTimeline } from '@/features/routine/DayTimeline';
import { usePersonalRoutine } from '@/features/routine/usePersonalRoutine';
import { campusNow, findNextClass, type UpcomingClass } from '@/lib/campusTime';
import { formatDay } from '@/lib/format';

const RoutineLink = () => (
  <Link to="/app/routine" className="link-line font-bold text-royal">
    See the whole week
  </Link>
);

function whenText({ date, item, isToday, isRunning }: UpcomingClass): string {
  if (isRunning) return 'Running now';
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
        <p className="mt-5 mb-4 font-semibold">
          {isTodayBusy ? formatDay(today.date) : `No classes today. Next: ${whenText(next)}`}
        </p>
        <DayTimeline
          week={routine.week}
          classes={isTodayBusy ? todayClasses : routine.classes.filter((item) => item.day === next.item.day)}
        />
        <p className="mt-5">
          <RoutineLink />
        </p>
      </>
    );
  });
  return (
    <Card className="mt-6">
      <SectionHeading>Today</SectionHeading>
      {content}
    </Card>
  );
}

/** Teacher: one class, large enough to read while walking to the room. */
export function TeacherNextClassCard() {
  const content = usePlan((routine) => {
    const next = findNextClass(routine);
    if (!next) return <EmptyState title="No more classes this semester" />;
    const { item } = next;
    const { periods } = routine.week;
    return (
      <div className="mt-6">
        <p className="font-bold text-crimson-dark">{whenText(next)}</p>
        <p className="mt-1 text-3xl leading-tight font-extrabold text-navy">{item.name}</p>
        <p className="mt-1 text-lg">{item.courseTitle}</p>
        <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2 font-semibold text-navy">
          <li className="flex items-center gap-2 tabular-nums">
            <Clock size={18} className="text-royal" aria-hidden />
            {periods[item.startPeriod]!.start} to {periods[item.startPeriod + item.length - 1]!.end}
          </li>
          <li className="flex items-center gap-2">
            <MapPin size={18} className="text-royal" aria-hidden /> {item.room}
          </li>
          <li className="flex items-center gap-2">
            <Users size={18} className="text-royal" aria-hidden /> {item.cohort ?? 'All cohorts'}
          </li>
        </ul>
        <p className="mt-6">
          <RoutineLink />
        </p>
      </div>
    );
  });
  return (
    <Card>
      <SectionHeading>Next class</SectionHeading>
      {content}
    </Card>
  );
}
