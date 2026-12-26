import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ChevronRight, CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import type { SectionDto, SemesterDto, SetupSummaryDto } from '@ums/shared';
import { Banner, BannerFacts } from '@/components/layout/Banner';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { semesterProgress } from '@/lib/campusTime';
import { cx } from '@/lib/cx';
import { formatDay, formatMoment } from '@/lib/format';
import { windowLabels, windowOf, windowText } from '@/lib/registrationWindow';
import { useActiveSemester } from '@/lib/semester';
import { CardLink } from './RoutineCards';
import { useRoutineOverview, useSemesterSections, useSetupSummary, type RoutineOverview } from './useAdminOverview';

const CHART_ROWS = 8;

function renderQuery<T>(query: UseQueryResult<T>, render: (data: T) => ReactNode, rows = 3) {
  if (query.isPending) return <LoadingRows rows={rows} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  return render(query.data);
}

function SemesterBanner({ semester }: { semester: SemesterDto }) {
  const { passedDays, totalDays, text } = semesterProgress(semester);
  return (
    <Banner title={semester.name} intro="Active semester">
      <div className="mt-4 max-w-md">
        <p className="mb-2 font-bold tabular-nums">{text}</p>
        <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-white/20">
          <span className="block h-full rounded-full bg-white" style={{ width: `${(passedDays / totalDays) * 100}%` }} />
        </span>
      </div>
      <BannerFacts
        facts={[
          ['First day', formatDay(semester.startDate)],
          ['Last day', formatDay(semester.endDate)],
        ]}
      />
    </Banner>
  );
}

interface Alert {
  text: string;
  detail: string;
  to: string;
  isProblem?: boolean;
}

/** What needs the admin now. Every line comes from a record in the database. */
function findAlerts(
  semester: SemesterDto | null,
  setup: SetupSummaryDto | undefined,
  sections: SectionDto[] | undefined,
  routine: RoutineOverview | undefined,
): Alert[] {
  const alerts: Alert[] = [];
  if (!semester) {
    alerts.push({
      text: 'No semester is active',
      detail: 'Routine and registration need one.',
      to: '/app/academics/semesters',
      isProblem: true,
    });
  }
  if (semester && routine && !routine.live) {
    alerts.push({
      text: 'No routine is live',
      detail: 'Students and teachers do not see any class times.',
      to: '/app/routine',
      isProblem: true,
    });
  }
  if (routine?.unplaced) {
    alerts.push({
      text: `${routine.unplaced} ${routine.unplaced === 1 ? 'class has' : 'classes have'} no place`,
      detail: routine.draft ? 'In the newest draft of the routine.' : 'In the live routine.',
      to: '/app/routine',
    });
  }
  const full = sections?.filter((item) => item.enrolledCount >= item.capacity) ?? [];
  if (full.length > 0) {
    alerts.push({
      text: `${full.length} ${full.length === 1 ? 'section is' : 'sections are'} full`,
      detail: full
        .slice(0, 3)
        .map((item) => `${item.course.label} ${item.label}`)
        .join(', '),
      to: '/app/sections',
    });
  }
  if (semester && windowOf(semester) === 'unset') {
    alerts.push({ text: 'Registration has no dates', detail: 'Students cannot register.', to: '/app/sections' });
  }
  if (setup?.departmentsWithoutIdCode) {
    alerts.push({
      text: `${setup.departmentsWithoutIdCode} departments have no student ID code`,
      detail: 'Their students cannot get an ID yet.',
      to: '/app/academics/departments',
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
    <ul className="-mx-3">
      {alerts.map(({ text, detail, to, isProblem }) => {
        const Icon = isProblem ? CircleAlert : TriangleAlert;
        return (
          <li key={text}>
            <Link to={to} className="flex items-center gap-3.5 rounded-control p-3 transition hover:bg-sky/60">
              <span
                className={cx(
                  'grid size-10 shrink-0 place-items-center rounded-control',
                  isProblem ? 'bg-crimson/10 text-crimson-dark' : 'bg-caution/10 text-caution',
                )}
              >
                <Icon size={19} aria-label={isProblem ? 'Problem' : 'Waiting'} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-navy">{text}</span>
                <span className="block text-sm">{detail}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-field" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function RoutineStatus({ live, draft, placed, unplaced }: RoutineOverview) {
  if (!live && !draft) return <EmptyState title="This semester has no routine yet" />;
  const total = placed + unplaced;
  return (
    <>
      <p className="text-3xl leading-none font-extrabold text-navy tabular-nums">
        {placed}
        <span className="text-base font-semibold text-slate">
          {' '}
          of {total} classes placed{draft ? ' in the draft' : ''}
        </span>
      </p>
      <ProgressBar value={placed} max={total} tone={unplaced > 0 ? 'caution' : 'positive'} className="mt-4" />
      <dl className="mt-5 divide-y divide-line">
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <dt className="font-semibold text-navy">For students and teachers</dt>
          <dd>{live ? <Badge tone="positive">Live since {formatMoment(live.publishedAt ?? live.createdAt)}</Badge> : <Badge tone="problem">Nothing live</Badge>}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
          <dt className="font-semibold text-navy">Newest draft</dt>
          <dd>{draft ? <Badge tone="caution">Started {formatMoment(draft.createdAt)}</Badge> : <Badge>No draft</Badge>}</dd>
        </div>
      </dl>
    </>
  );
}

/** Bars from the fullest section down. The numbers stand next to each bar. */
function SeatsChart({ sections }: { sections: SectionDto[] }) {
  if (sections.length === 0) return <EmptyState title="This semester has no sections yet" />;
  const share = (item: SectionDto) => item.enrolledCount / item.capacity;
  const sorted = [...sections].sort((a, b) => share(b) - share(a) || b.enrolledCount - a.enrolledCount);
  const taken = sections.reduce((sum, item) => sum + item.enrolledCount, 0);
  const seats = sections.reduce((sum, item) => sum + item.capacity, 0);
  return (
    <>
      <p className="mb-5">
        <strong className="text-2xl font-extrabold text-navy tabular-nums">{taken}</strong> of {seats} seats taken in{' '}
        {sections.length} sections
      </p>
      <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
        {sorted.slice(0, CHART_ROWS).map((item) => {
          const isFull = item.enrolledCount >= item.capacity;
          return (
            <li key={item.id}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="font-semibold text-navy">
                  {item.course.label} {item.label}
                </span>
                <span className={cx('tabular-nums', isFull && 'font-bold text-crimson-dark')}>
                  {item.enrolledCount} of {item.capacity}
                  {isFull && ', full'}
                </span>
              </div>
              <ProgressBar value={item.enrolledCount} max={item.capacity} tone={isFull ? 'problem' : 'royal'} className="mt-1.5" />
            </li>
          );
        })}
      </ul>
      {sections.length > CHART_ROWS && (
        <p className="mt-5 text-sm">The {CHART_ROWS} sections with the largest share of taken seats.</p>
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
    count('Cohorts', data.cohorts, '/app/academics/cohorts'),
    count('Courses', data.courses, '/app/academics/courses'),
    count('Rooms', data.rooms, '/app/academics/rooms'),
    count('Teachers', data.teachers, '/app/users/teachers'),
    count('Students', data.students, '/app/users/students'),
  ];
}

function SetupList({ data }: { data: SetupSummaryDto }) {
  const items = setupItems(data);
  const done = items.filter((item) => item.isDone).length;
  return (
    <>
      <p className="mb-2 font-semibold text-navy tabular-nums">
        {done} of {items.length} ready
      </p>
      <ProgressBar value={done} max={items.length} tone={done === items.length ? 'positive' : 'caution'} />
      <ul className="-mx-3 mt-4">
        {items.map(({ label, detail, to, isDone }) => (
          <li key={label}>
            <Link to={to} className="flex items-center gap-3 rounded-control px-3 py-2.5 transition hover:bg-sky/60">
              {isDone ? (
                <CircleCheck size={18} className="shrink-0 text-positive" aria-label="Done" />
              ) : (
                <TriangleAlert size={18} className="shrink-0 text-caution" aria-label="Waiting" />
              )}
              <span className="font-semibold text-navy">{label}</span>
              <span className="ml-auto text-right text-sm tabular-nums">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Answers "what needs me". */
export function AdminDashboard() {
  const active = useActiveSemester();
  const semester = active.data ?? null;
  const setup = useSetupSummary();
  const sections = useSemesterSections(semester?.id);
  const routine = useRoutineOverview(semester?.id);

  const isLoading = active.isPending || setup.isPending || (semester && (sections.isPending || routine.isPending));
  const failed = [active, setup, ...(semester ? [sections, routine] : [])].filter((query) => query.isError);
  const state = semester && windowOf(semester);

  return (
    <>
      {semester ? <SemesterBanner semester={semester} /> : <Banner title="Dashboard" />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card labelledBy="alerts-title">
            <CardTitle id="alerts-title">Needs attention</CardTitle>
            <div className="mt-5">
              {isLoading ? (
                <LoadingRows rows={3} />
              ) : failed.length > 0 ? (
                <ErrorState error={failed[0]!.error} onRetry={() => failed.forEach((query) => void query.refetch())} />
              ) : (
                <AlertList alerts={findAlerts(semester, setup.data, sections.data, routine.data)} />
              )}
            </div>
          </Card>
          {semester && state && (
            <Card labelledBy="seats-title">
              <CardTitle id="seats-title" action={<CardLink to="/app/sections">Go to sections</CardLink>}>
                Course registration
              </CardTitle>
              <p className="mt-4 mb-5 flex flex-wrap items-center gap-2 text-sm">
                <Badge tone={windowLabels[state].tone}>{windowLabels[state].label}</Badge>
                {windowText({ state, opensAt: semester.registrationOpensAt, closesAt: semester.registrationClosesAt })}
              </p>
              {renderQuery(sections, (data) => (
                <SeatsChart sections={data} />
              ))}
            </Card>
          )}
        </div>
        <div className="space-y-6">
          {semester && (
            <Card labelledBy="routine-title">
              <CardTitle id="routine-title" action={<CardLink to="/app/routine">Open routine</CardLink>}>
                Class routine
              </CardTitle>
              <div className="mt-5">
                {renderQuery(routine, (data) => (
                  <RoutineStatus {...data} />
                ))}
              </div>
            </Card>
          )}
          <Card labelledBy="setup-title">
            <CardTitle id="setup-title">Academic setup</CardTitle>
            <div className="mt-5">
              {renderQuery(
                setup,
                (data) => (
                  <SetupList data={data} />
                ),
                6,
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
