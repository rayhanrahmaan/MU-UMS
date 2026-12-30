import type { ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CircleCheck,
  ClipboardCheck,
  IdCard,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import type { ExamScheduleDto, SectionDto, SemesterDto, SetupSummaryDto } from '@ums/shared';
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
import { EventsCard, NoticesCard } from '@/features/notices/NewsCards';
import { api } from '@/lib/api';
import { formatMoment } from '@/lib/format';
import { windowOf } from '@/lib/registrationWindow';
import { useActiveSemester } from '@/lib/semester';
import { CardLink, CardNote } from './RoutineCards';
import { SemesterMeter } from './SemesterMeter';
import { findStage, STAGES, type Stage } from './semesterStage';
import { useRoutineOverview, useSemesterSections, useSetupSummary, type RoutineOverview } from './useAdminOverview';

const CHART_ROWS = 7;

function renderQuery<T>(query: UseQueryResult<T>, render: (data: T) => ReactNode, rows = 3) {
  if (query.isPending) return <LoadingRows rows={rows} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return render(query.data);
}

function StageSteps({ current }: { current: Stage }) {
  const position = STAGES.indexOf(current);
  return (
    <ol aria-label="Stages of the semester" className="mt-[22px] grid grid-cols-2 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
      {STAGES.map((stage, index) => {
        const state = index < position ? 'done' : index === position ? 'current' : 'next';
        return (
          <li key={stage} className="stage" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            {stage}
            {state === 'done' && <span className="sr-only">, done</span>}
          </li>
        );
      })}
    </ol>
  );
}

interface Alert {
  text: string;
  detail: string;
  to: string;
  /** The word on the button. */
  action: string;
  icon: LucideIcon;
  isProblem?: boolean;
}

/** What needs the admin now. Every line comes from a record in the database. */
function findAlerts(
  semester: SemesterDto | null,
  setup: SetupSummaryDto | undefined,
  sections: SectionDto[] | undefined,
  routine: RoutineOverview | undefined,
  exams: ExamScheduleDto | undefined,
): Alert[] {
  const alerts: Alert[] = [];
  if (!semester) {
    alerts.push({
      text: 'No semester is active',
      detail: 'Routine and registration need one.',
      to: '/app/academics/semesters',
      action: 'Choose',
      icon: CalendarRange,
      isProblem: true,
    });
  }
  if (semester && routine && !routine.live) {
    alerts.push({
      text: 'No routine is live',
      detail: 'Students and teachers do not see any class times.',
      to: '/app/routine',
      action: 'Publish',
      icon: CalendarDays,
      isProblem: true,
    });
  }
  const submitted = sections?.filter((item) => item.resultStatus === 'submitted').length ?? 0;
  if (submitted > 0) {
    alerts.push({
      text: `${submitted} ${submitted === 1 ? 'result waits' : 'results wait'} for approval`,
      detail: 'Submitted by teachers.',
      to: '/app/results',
      action: 'Review',
      icon: ClipboardCheck,
    });
  }
  const approved = sections?.filter((item) => item.resultStatus === 'approved').length ?? 0;
  if (approved > 0) {
    alerts.push({
      text: `${approved} ${approved === 1 ? 'result is' : 'results are'} ready to publish`,
      detail: 'Students do not see them yet.',
      to: '/app/results',
      action: 'Publish',
      icon: ClipboardCheck,
    });
  }
  if (routine?.unplaced) {
    alerts.push({
      text: `${routine.unplaced} ${routine.unplaced === 1 ? 'class is' : 'classes are'} not placed`,
      detail: routine.draft ? 'In the newest draft of the routine.' : 'In the live routine.',
      to: '/app/routine',
      action: 'Place',
      icon: TriangleAlert,
    });
  }
  const clashing = exams?.sections.filter((item) => item.clashCount > 0) ?? [];
  if (clashing.length > 0) {
    alerts.push({
      text: 'Students have two exams at the same time',
      detail: clashing.map((item) => item.section.name).join(', '),
      to: '/app/exams',
      action: 'Fix',
      icon: CalendarClock,
      isProblem: true,
    });
  }
  const examsToSet = exams?.sections.filter((item) => !item.exam).length ?? 0;
  if (examsToSet > 0) {
    alerts.push({
      text: `${examsToSet} ${examsToSet === 1 ? 'section has' : 'sections have'} no exam date`,
      detail: 'Admit cards show "Not set yet" for them.',
      to: '/app/exams',
      action: 'Set dates',
      icon: CalendarClock,
    });
  }
  const full = sections?.filter((item) => item.enrolledCount >= item.capacity) ?? [];
  if (full.length > 0) {
    alerts.push({
      text: `${full.length} ${full.length === 1 ? 'section is' : 'sections are'} full`,
      detail: `${full
        .slice(0, 3)
        .map((item) => `${item.course.label} ${item.label}`)
        .join(', ')}${full.length > 3 ? ' and more' : ''}`,
      to: '/app/sections',
      action: 'View',
      icon: Users,
    });
  }
  if (semester && windowOf(semester) === 'unset') {
    alerts.push({
      text: 'Registration has no dates',
      detail: 'Students cannot register.',
      to: '/app/sections',
      action: 'Set dates',
      icon: CalendarRange,
    });
  }
  if (setup?.departmentsWithoutIdCode) {
    alerts.push({
      text: `${setup.departmentsWithoutIdCode} departments have no student ID code`,
      detail: 'Their students cannot get an ID yet.',
      to: '/app/academics/departments',
      action: 'Add codes',
      icon: IdCard,
    });
  }
  return alerts;
}

function AlertList({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) {
    return (
      <p className="flex items-center gap-2.5 font-semibold text-positive">
        <CircleCheck size={20} className="shrink-0" aria-hidden /> Nothing needs you right now.
      </p>
    );
  }
  return (
    <RowList>
      {alerts.map(({ text, detail, to, action, icon, isProblem }) => (
        <Row
          key={text}
          icon={icon}
          iconTone={isProblem ? 'problem' : 'caution'}
          title={text}
          detail={detail}
          end={
            <SoftLink to={to} about={text}>
              {action}
            </SoftLink>
          }
        />
      ))}
    </RowList>
  );
}

function RoutineStatus({ live, draft, placed, unplaced }: RoutineOverview) {
  const total = placed + unplaced;
  return (
    <>
      {live || draft ? (
        <>
          <p className="text-[34px] leading-tight font-extrabold text-navy tabular-nums">
            {placed} of {total}
          </p>
          <p className="text-[13px]">classes placed in the {draft ? 'newest draft' : 'live routine'}</p>
          <ProgressBar value={placed} max={total} className="mt-3" />
        </>
      ) : (
        <p>This semester has no routine yet.</p>
      )}
      <p className="mt-4 mb-5">
        {live ? (
          <Badge tone="positive">Live since {formatMoment(live.publishedAt ?? live.createdAt)}</Badge>
        ) : (
          <Badge tone="problem">Nothing is live</Badge>
        )}
      </p>
      <MainLink to="/app/routine">Open routine</MainLink>
    </>
  );
}

/** Seats of all sections of a course together, from the fullest course down. */
function SeatsByCourse({ sections }: { sections: SectionDto[] }) {
  if (sections.length === 0) return <EmptyState title="This semester has no sections yet" />;
  const byCourse = new Map<string, { label: string; title: string; taken: number; seats: number }>();
  for (const { course, enrolledCount, capacity } of sections) {
    const item = byCourse.get(course.id) ?? { label: course.label, title: course.title, taken: 0, seats: 0 };
    item.taken += enrolledCount;
    item.seats += capacity;
    byCourse.set(course.id, item);
  }
  const courses = [...byCourse.values()].sort(
    (a, b) => b.taken / b.seats - a.taken / a.seats || a.label.localeCompare(b.label),
  );
  const full = courses.filter((item) => item.taken >= item.seats);
  return (
    <>
      <ul className="space-y-[15px]">
        {courses.slice(0, CHART_ROWS).map(({ label, title, taken, seats }) => (
          <li key={label}>
            <p className="flex justify-between gap-3 text-sm font-semibold text-navy">
              <span className="min-w-0">{title}</span>
              <span className="shrink-0 tabular-nums">
                {taken} of {seats}
              </span>
            </p>
            <ProgressBar value={taken} max={seats} tone={taken >= seats ? 'problem' : 'royal'} className="mt-[7px]" />
          </li>
        ))}
      </ul>
      {full.length > 0 && (
        <p className="mt-4 text-[13px] font-semibold text-crimson-dark">
          Full: {full.map((item) => item.title).join(', ')}.
        </p>
      )}
      {courses.length > CHART_ROWS && (
        <p className="mt-4 text-[13px]">
          The {CHART_ROWS} fullest of {courses.length} courses.
        </p>
      )}
    </>
  );
}

interface SetupItem {
  label: string;
  detail: string;
  to: string;
  isDone: boolean;
}

function setupItems(data: SetupSummaryDto): SetupItem[] {
  const count = (label: string, value: number, to: string): SetupItem => ({
    label,
    detail: value > 0 ? `${value} added` : 'None yet',
    to,
    isDone: value > 0,
  });
  return [
    {
      label: 'Active semester',
      detail: data.activeSemester ?? 'Not chosen',
      to: '/app/academics/semesters',
      isDone: data.activeSemester !== null,
    },
    count('Departments', data.departments, '/app/academics/departments'),
    {
      label: 'Student ID codes',
      detail: data.departmentsWithoutIdCode > 0 ? `${data.departmentsWithoutIdCode} missing` : 'All set',
      to: '/app/academics/departments',
      isDone: data.departments > 0 && data.departmentsWithoutIdCode === 0,
    },
    count('Programs', data.programs, '/app/academics/programs'),
    count('Batch-Sections', data.cohorts, '/app/academics/cohorts'),
    count('Courses', data.courses, '/app/academics/courses'),
    count('Rooms', data.rooms, '/app/academics/rooms'),
    count('Teachers', data.teachers, '/app/users/teachers'),
    count('Students', data.students, '/app/users/students'),
  ];
}

function SetupList({ items }: { items: SetupItem[] }) {
  return (
    <ul className="-mx-3 max-lg:divide-y max-lg:divide-[#edf0f7] lg:grid lg:grid-cols-3 lg:gap-x-6">
      {items.map(({ label, detail, to, isDone }) => (
        <li key={label}>
          <Link to={to} className="flex items-center gap-3 rounded-control px-3 py-2.5 transition hover:bg-[#f3f6fd]">
            {isDone ? (
              <CircleCheck size={18} className="shrink-0 text-positive" aria-label="Done" />
            ) : (
              <TriangleAlert size={18} className="shrink-0 text-caution" aria-label="Waiting" />
            )}
            <span className="font-semibold text-navy">{label}</span>
            <span className="ml-auto text-right text-[13px] tabular-nums">{detail}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Answers "what needs me". */
export function AdminDashboard() {
  const active = useActiveSemester();
  const semester = active.data ?? null;
  const setup = useSetupSummary();
  const sections = useSemesterSections(semester?.id);
  const routine = useRoutineOverview(semester?.id);
  const attendance = useAttendanceOverview();
  const exams = useQuery({
    queryKey: ['exams'],
    queryFn: () => api<ExamScheduleDto>('/exams'),
    enabled: semester !== null,
  });

  const queries = [active, setup, ...(semester ? [sections, routine, exams] : [])];
  const isLoading = queries.some((query) => query.isPending);
  const failed = queries.filter((query) => query.isError);
  const isReady = !isLoading && failed.length === 0;
  const alerts = isReady ? findAlerts(semester, setup.data, sections.data, routine.data, exams.data) : [];
  const stage =
    semester && setup.data && sections.data && routine.data
      ? findStage(semester, setup.data, sections.data, routine.data)
      : null;
  const items = setup.data ? setupItems(setup.data) : [];

  return (
    <>
      <Banner
        title={
          semester
            ? `${semester.name}${stage ? ` is in the ${stage.stage.toLowerCase()} stage` : ''}`
            : active.isPending
              ? 'Dashboard'
              : 'No semester is active'
        }
        detail={stage?.detail}
      >
        {stage && <StageSteps current={stage.stage} />}
      </Banner>
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card labelledBy="alerts-title">
          <CardTitle
            id="alerts-title"
            action={
              alerts.length > 0 && (
                <CardNote>
                  {alerts.length} {alerts.length === 1 ? 'item' : 'items'}
                </CardNote>
              )
            }
          >
            Needs your action
          </CardTitle>
          <div className="mt-4">
            {isLoading ? (
              <LoadingRows rows={3} />
            ) : failed.length > 0 ? (
              <ErrorState error={failed[0]!.error} onRetry={() => failed.forEach((query) => void query.refetch())} />
            ) : (
              <AlertList alerts={alerts} />
            )}
          </div>
        </Card>
        {semester && (
          <Card labelledBy="routine-title">
            <CardTitle id="routine-title">Routine status</CardTitle>
            <div className="mt-4">
              {renderQuery(routine, (data) => (
                <RoutineStatus {...data} />
              ))}
            </div>
            <div className="mt-6 border-t border-line pt-5">
              <SemesterMeter semester={semester} />
            </div>
          </Card>
        )}
        {semester && (
          <Card labelledBy="attendance-title">
            <CardTitle id="attendance-title" action={<CardLink to="/app/analytics">See analytics</CardLink>}>
              Attendance by week
            </CardTitle>
            <div className="mt-4">
              {renderQuery(attendance, (data) => (
                <WeekTrend weeks={data.weeks} />
              ))}
            </div>
          </Card>
        )}
        {semester && (
          <Card labelledBy="seats-title">
            <CardTitle id="seats-title" action={<CardLink to="/app/sections">Go to sections</CardLink>}>
              Seats filled by course
            </CardTitle>
            <div className="mt-4">
              {renderQuery(
                sections,
                (data) => (
                  <SeatsByCourse sections={data} />
                ),
                5,
              )}
            </div>
          </Card>
        )}
        <NoticesCard />
        <EventsCard />
        <Card labelledBy="setup-title" className="lg:col-span-2">
          <CardTitle
            id="setup-title"
            action={
              items.length > 0 && (
                <CardNote>
                  {items.filter((item) => item.isDone).length} of {items.length} ready
                </CardNote>
              )
            }
          >
            Academic setup
          </CardTitle>
          <div className="mt-3">{renderQuery(setup, () => <SetupList items={items} />, 6)}</div>
        </Card>
      </div>
    </>
  );
}
