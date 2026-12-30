import { ClipboardCheck, ClipboardPen } from 'lucide-react';
import {
  isLowAttendance,
  WEEKDAYS,
  type SectionAttendance,
  type SectionDto,
  type SectionResultDto,
  type WeeklyClass,
} from '@ums/shared';
import { Banner } from '@/components/layout/Banner';
import { Badge } from '@/components/ui/Badge';
import { MainLink, SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useAttendanceOverview } from '@/features/attendance/queries';
import { WeekTrend } from '@/features/attendance/WeekTrend';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { NoticesCard } from '@/features/notices/NewsCards';
import { useSectionResults } from '@/features/results/queries';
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
  const attendance = useAttendanceOverview();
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
  const last = attendance.data?.sections.find((entry) => entry.section.id === item.sectionId)?.lastPercent ?? null;
  return (
    <Banner
      intro={isRunning ? `Class now until ${end} in ${item.room}` : `Next class ${when} in ${item.room}`}
      title={`${item.courseTitle}, ${item.cohort ?? `section ${section?.label ?? item.name}`}`}
      detail={
        section &&
        `${item.name}${item.kind === 'lab' ? ', lab' : ''}. ${section.enrolledCount} students.${
          last === null ? '' : ` Last attendance was ${last}%.`
        }`
      }
    >
      <StartAttendance section={item.sectionId} />
    </Banner>
  );
}

interface SectionCardProps {
  section: SectionDto;
  classes: WeeklyClass[];
  attendance?: SectionAttendance;
}

function SectionCard({ section, classes, attendance }: SectionCardProps) {
  const { id, course, label, cohort, enrolledCount } = section;
  const percent = attendance?.percent ?? null;
  const students = `${enrolledCount} ${enrolledCount === 1 ? 'student' : 'students'}`;
  const days = classes.map((item) => WEEKDAYS[item.day]!.slice(0, 3)).join(', ');
  return (
    <li className="relative overflow-hidden rounded-card bg-white p-5 shadow-soft">
      <span aria-hidden className="absolute top-0 -right-3.5 size-[34px] -skew-x-[18deg] bg-crimson" />
      <p className="pr-8 text-[13px]">{cohort?.label ?? 'All Batch-Sections'}</p>
      <h3 className="pr-8 leading-snug font-extrabold text-navy">
        {course.label} {label}
      </h3>
      <p className="text-[13px]">{course.title}</p>
      <p className="mt-3 text-[34px] leading-tight font-extrabold text-navy tabular-nums">
        {percent === null ? enrolledCount : `${percent}%`}
      </p>
      <p className="text-[13px] tabular-nums">
        {percent === null ? 'students, no attendance yet' : `average attendance, ${students}`}
      </p>
      <ProgressBar value={percent ?? 0} max={100} tone={isLowAttendance(percent) ? 'problem' : 'royal'} className="mt-3" />
      <p className="mt-3 mb-4 text-[13px] font-semibold text-navy">{days || 'No class times yet'}</p>
      <SoftLink to={`/app/reports/${id}`} about={`${course.label} ${label}`}>
        Open section
      </SoftLink>
    </li>
  );
}

/** The parts with empty marks in every draft. A section without any mark is one row. */
function MarksToFinish({ results }: { results: SectionResultDto[] }) {
  const drafts = results.filter((item) => item.status === 'draft' && item.studentCount > 0);
  if (drafts.length === 0) return <p className="font-semibold text-positive">Nothing is waiting. All marks are submitted.</p>;
  return (
    <RowList>
      {drafts.flatMap(({ section, parts, studentCount, missing }) => {
        if (missing === 0) {
          return [
            <Row
              key={section.id}
              icon={ClipboardCheck}
              title={section.name}
              detail="All marks are entered"
              end={<Badge tone="info">Ready to submit</Badge>}
            />,
          ];
        }
        if (parts.every((part) => part.entered === 0)) {
          return [
            <Row
              key={section.id}
              icon={ClipboardPen}
              iconTone="problem"
              title={section.name}
              detail={`${studentCount} students`}
              end={<Badge tone="problem">Not started</Badge>}
            />,
          ];
        }
        return parts
          .filter((part) => part.entered < studentCount)
          .map((part) => (
            <Row
              key={`${section.id} ${part.name}`}
              icon={ClipboardPen}
              iconTone="caution"
              title={section.name}
              detail={`${part.name}, ${part.entered} of ${studentCount} entered`}
              end={<Badge tone="caution">{studentCount - part.entered} left</Badge>}
            />
          ));
      })}
    </RowList>
  );
}

/** Answers "which class is next". */
export function TeacherDashboard() {
  const { name, teacher } = useCurrentUser();
  const routine = usePersonalRoutine();
  const sections = useOwnSections();
  const attendance = useAttendanceOverview();
  const results = useSectionResults();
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
            attendance={attendance.data?.sections.find((item) => item.section.id === section.id)}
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

  function renderMarks() {
    if (results.isPending) return <LoadingRows rows={3} />;
    if (results.isError) return <ErrorState error={results.error} onRetry={() => void results.refetch()} />;
    return <MarksToFinish results={results.data} />;
  }

  function renderTrend() {
    if (attendance.isPending) return <LoadingRows rows={3} />;
    if (attendance.isError) return <ErrorState error={attendance.error} onRetry={() => void attendance.refetch()} />;
    return <WeekTrend weeks={attendance.data.weeks} />;
  }

  return (
    <>
      <NextClassBanner name={name} />
      {renderSections()}
      <div className="mt-[22px] grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-[22px]">
          <Card labelledBy="trend-title">
            <CardTitle id="trend-title" action={<CardLink to="/app/reports">See reports</CardLink>}>
              Attendance trend
            </CardTitle>
            <div className="mt-4">{renderTrend()}</div>
          </Card>
          <DayCard showCohort />
          <NoticesCard />
        </div>
        <div className="space-y-[22px]">
          <Card labelledBy="marks-title">
            <CardTitle id="marks-title" action={<CardLink to="/app/marks">Enter marks</CardLink>}>
              Marks to finish
            </CardTitle>
            <div className="mt-3">{renderMarks()}</div>
          </Card>
          <Card labelledBy="load-title">
            <CardTitle id="load-title" action={<CardLink to="/app/routine">See my week</CardLink>}>
              Classes per day
            </CardTitle>
            <div className="mt-4">{renderLoad()}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
