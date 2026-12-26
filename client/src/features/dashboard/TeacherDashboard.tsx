import { WEEKDAYS, type SectionDto, type WeeklyClass } from '@ums/shared';
import { Banner } from '@/components/layout/Banner';
import { MainLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { usePersonalRoutine } from '@/features/routine/usePersonalRoutine';
import { useOwnSections } from '@/features/sections/useOwnSections';
import { findNextClass } from '@/lib/campusTime';
import { formatDay } from '@/lib/format';
import { useNow } from '@/lib/useNow';
import { CardLink, DayCard, WeekLoad } from './RoutineCards';

/** Works on every day. A class outside the routine is saved as an extra class. */
const StartAttendance = ({ section }: { section?: string }) => (
  <div className="mt-5">
    <MainLink to={section ? `/app/attendance?section=${section}` : '/app/attendance'} isOnNavy>
      Start Live QR Attendance
    </MainLink>
  </div>
);

function NextClassBanner({ name }: { name: string }) {
  const routine = usePersonalRoutine();
  const sections = useOwnSections();
  // Renews the banner when a class starts or ends.
  useNow();

  const next = routine.data && findNextClass(routine.data);
  if (!next) {
    const detail = routine.isPending
      ? 'Loading your classes'
      : routine.isError
        ? 'Your classes could not be loaded'
        : routine.data.isPublished
          ? 'You have no more classes this semester'
          : 'The routine is not published yet';
    return (
      <Banner title={name} detail={detail}>
        <StartAttendance />
      </Banner>
    );
  }
  const { item, isRunning, isToday, date } = next;
  const { periods } = routine.data!.week;
  const start = periods[item.startPeriod]!.start;
  const end = periods[item.startPeriod + item.length - 1]!.end;
  const when = isToday ? `at ${start}` : `on ${WEEKDAYS[item.day]}, ${formatDay(date)} at ${start}`;
  const section = sections.data?.find((entry) => entry.id === item.sectionId);
  return (
    <Banner
      intro={isRunning ? `Class now until ${end} in ${item.room}` : `Next class ${when} in ${item.room}`}
      title={`${item.courseTitle}, ${item.cohort ?? `section ${section?.label ?? item.name}`}`}
      detail={
        section && `${item.name}${item.kind === 'lab' ? ', lab' : ''}. ${section.enrolledCount} students registered.`
      }
    >
      <StartAttendance section={item.sectionId} />
    </Banner>
  );
}

function SectionCard({ section, classes }: { section: SectionDto; classes: WeeklyClass[] }) {
  const { course, label, cohort, enrolledCount, capacity } = section;
  const isFull = enrolledCount >= capacity;
  const days = classes.map((item) => WEEKDAYS[item.day]!.slice(0, 3)).join(', ');
  return (
    <li className="relative overflow-hidden rounded-card bg-white p-5 shadow-soft">
      <span aria-hidden className="absolute top-0 -right-3.5 size-[34px] -skew-x-[18deg] bg-crimson" />
      <p className="pr-8 text-[13px]">{cohort?.label ?? 'All cohorts'}</p>
      <h3 className="pr-8 leading-snug font-extrabold text-navy">
        {course.label} {label}
      </h3>
      <p className="text-[13px]">{course.title}</p>
      <p className="mt-3 text-[34px] leading-tight font-extrabold text-navy tabular-nums">{enrolledCount}</p>
      <p className="text-[13px] tabular-nums">
        students of {capacity} seats{isFull && ', full'}
      </p>
      <ProgressBar value={enrolledCount} max={capacity} tone={isFull ? 'problem' : 'royal'} className="mt-3" />
      <p className="mt-3 text-[13px] font-semibold text-navy">{days || 'No class times yet'}</p>
    </li>
  );
}

/** Answers "which class is next". */
export function TeacherDashboard() {
  const { name, teacher } = useCurrentUser();
  const routine = usePersonalRoutine();
  const sections = useOwnSections();
  if (!teacher) return <EmptyState title="This account has no teacher record">Contact the administrator.</EmptyState>;

  function renderSections() {
    if (sections.isPending || sections.isError || sections.data.length === 0) {
      return (
        <Card>
          {sections.isPending ? (
            <LoadingRows rows={2} />
          ) : sections.isError ? (
            <ErrorState error={sections.error} onRetry={() => void sections.refetch()} />
          ) : (
            <EmptyState title="You have no sections this semester" />
          )}
        </Card>
      );
    }
    return (
      <ul
        aria-label="My sections"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-[22px]"
      >
        {sections.data.map((section) => (
          <SectionCard
            key={section.id}
            section={section}
            classes={routine.data?.classes.filter((item) => item.sectionId === section.id) ?? []}
          />
        ))}
      </ul>
    );
  }

  function renderLoad() {
    if (routine.isPending) return <LoadingRows rows={4} />;
    if (routine.isError) return <ErrorState error={routine.error} onRetry={() => void routine.refetch()} />;
    if (!routine.data.isPublished) return <EmptyState title="The routine is not published yet" />;
    return <WeekLoad week={routine.data.week} classes={routine.data.classes} limit={teacher!.maxPeriodsPerDay} />;
  }

  return (
    <>
      <NextClassBanner name={name} />
      {renderSections()}
      <div className="mt-[22px] grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <DayCard showCohort />
        <Card labelledBy="load-title">
          <CardTitle id="load-title" action={<CardLink to="/app/routine">See my week</CardLink>}>
            Classes per day
          </CardTitle>
          <div className="mt-4">{renderLoad()}</div>
        </Card>
      </div>
    </>
  );
}
