import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Layers } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  attendancePercent,
  campusNow,
  isLowAttendance,
  toMinutes,
  type AttendanceSessionDetailDto,
  type AttendanceSessionDto,
  type PersonalRoutineDto,
  type SectionDto,
} from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { MainLink, SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { MainButton } from '@/components/ui/MainButton';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, FormError, LoadingRows } from '@/components/ui/States';
import { usePersonalRoutine } from '@/features/routine/usePersonalRoutine';
import { useOwnSections } from '@/features/sections/useOwnSections';
import { api, messageOf } from '@/lib/api';
import { projectorPath, sessionPath, whenText } from './attendanceView';

const useSessions = () =>
  useQuery({
    queryKey: ['attendance', 'sessions'],
    queryFn: () => api<AttendanceSessionDto[]>('/attendance/sessions'),
  });

const nameOf = (section: SectionDto) => `${section.course.label} ${section.label}`;

/** Periods of today when the routine has a class of this section. */
function plannedPeriods({ semester, classes }: PersonalRoutineDto, section: string): number[] {
  const today = campusNow();
  if (!semester || today.date < semester.startDate || today.date > semester.endDate) return [];
  return classes.filter((item) => item.sectionId === section && item.day === today.day).map((item) => item.startPeriod);
}

/** The class of the routine that is on now or next. Without one, the period of the current time. */
function suggestPeriod(routine: PersonalRoutineDto, planned: number[], used: number[]): number {
  const { minutes } = campusNow();
  const free = routine.week.periods.map((_, index) => index).filter((index) => !used.includes(index));
  const pick = (list: number[]) =>
    list.find((index) => toMinutes(routine.week.periods[index]!.end) > minutes) ?? list.at(-1);
  return pick(planned.filter((index) => free.includes(index))) ?? pick(free) ?? 0;
}

interface StartFormProps {
  sections: SectionDto[];
  routine: PersonalRoutineDto;
  sessions: AttendanceSessionDto[];
}

function StartForm({ sections, routine, sessions }: StartFormProps) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const [sectionId, setSectionId] = useState(
    () => (sections.find((item) => item.id === params.get('section')) ?? sections[0]!).id,
  );
  const [chosenPeriod, setChosenPeriod] = useState<number | null>(null);

  const section = sections.find((item) => item.id === sectionId)!;
  const today = campusNow().date;
  const used = sessions
    .filter((item) => item.section.id === sectionId && item.date === today)
    .map((item) => item.startPeriod);
  const planned = plannedPeriods(routine, sectionId);
  const period = chosenPeriod ?? suggestPeriod(routine, planned, used);
  const isExtra = !planned.includes(period);

  const start = useMutation({
    mutationFn: () =>
      api<AttendanceSessionDetailDto>('/attendance/sessions', {
        method: 'POST',
        body: { section: sectionId, startPeriod: period },
      }),
    onSuccess: (session) => {
      client.setQueryData(['attendance', 'session', session.id], session);
      void client.invalidateQueries({ queryKey: ['attendance', 'sessions'] });
      void navigate(projectorPath(session.id));
    },
    onError: () => {
      if (document.fullscreenElement) void document.exitFullscreen();
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // Browsers allow full screen only directly after a click, so it cannot wait for the server.
        document.documentElement.requestFullscreen?.().catch(() => undefined);
        start.mutate();
      }}
    >
      <Field
        label="Section"
        icon={Layers}
        hint={`${section.enrolledCount} ${section.enrolledCount === 1 ? 'student' : 'students'} registered.`}
      >
        {(control) => (
          <select
            {...control}
            value={sectionId}
            onChange={(event) => {
              setSectionId(event.target.value);
              setChosenPeriod(null);
              start.reset();
            }}
          >
            {sections.map((item) => (
              <option key={item.id} value={item.id}>
                {nameOf(item)}, {item.course.title}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="mt-2">
        <Field
          label="Period today"
          icon={Clock}
          hint={isExtra ? 'Not in the routine today. It is saved as an extra class.' : 'This class is in your routine.'}
        >
          {(control) => (
            <select {...control} value={period} onChange={(event) => setChosenPeriod(Number(event.target.value))}>
              {routine.week.periods.map((item, index) => (
                <option key={item.start} value={index} disabled={used.includes(index)}>
                  {item.start} to {item.end}
                  {used.includes(index) ? ', already taken' : planned.includes(index) ? ', in your routine' : ''}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      {start.isError && (
        <div className="mt-2">
          <FormError>{messageOf(start.error)}</FormError>
        </div>
      )}
      <MainButton status={start.isPending ? 'loading' : 'idle'} busyLabel="Starting" className="mt-3">
        Start Live QR Attendance
      </MainButton>
    </form>
  );
}

function RecentList({ sessions }: { sessions: AttendanceSessionDto[] }) {
  if (sessions.length === 0) return <EmptyState title="No attendance yet">Your classes appear here.</EmptyState>;
  return (
    <RowList>
      {sessions.map((session) => {
        const percent = attendancePercent(session.counts);
        return (
          <Row
            key={session.id}
            title={
              <span className="flex flex-wrap items-center gap-2">
                {session.section.name}
                {session.isExtra && <Badge tone="info">Extra class</Badge>}
              </span>
            }
            detail={
              <span className="tabular-nums">
                {whenText(session)}. {session.counts.present + session.counts.late} of {session.studentCount} came
              </span>
            }
            end={
              <span className="flex items-center gap-3">
                {percent !== null && (
                  <span
                    className={
                      isLowAttendance(percent)
                        ? 'font-extrabold text-crimson-dark tabular-nums'
                        : 'font-extrabold text-navy tabular-nums'
                    }
                  >
                    {percent}%
                  </span>
                )}
                <SoftLink to={sessionPath(session.id)} about={`${session.section.name}, ${whenText(session)}`}>
                  Open
                </SoftLink>
              </span>
            }
          />
        );
      })}
    </RowList>
  );
}

export function TeacherAttendancePage() {
  const sections = useOwnSections();
  const routine = usePersonalRoutine();
  const sessions = useSessions();
  const open = sessions.data?.filter((item) => item.status === 'open') ?? [];
  const queries = [sections, routine, sessions];
  const failed = queries.filter((query) => query.isError);

  function renderStart() {
    if (failed.length > 0) {
      return <ErrorState error={failed[0]!.error} onRetry={() => failed.forEach((query) => void query.refetch())} />;
    }
    if (!sections.data || !routine.data || !sessions.data) return <LoadingRows rows={3} />;
    if (sections.data.length === 0) return <EmptyState title="You have no sections this semester" />;
    return <StartForm sections={sections.data} routine={routine.data} sessions={sessions.data} />;
  }

  return (
    <>
      <PageHeader
        title="Live attendance"
        description="Show a QR code in class. Students scan it with their phone, and the code changes every 10 seconds."
      />
      {open.length > 0 && (
        <Card labelledBy="open-title" className="mb-[22px]">
          <CardTitle id="open-title">Open now</CardTitle>
          <div className="mt-3">
            <RowList>
              {open.map((session) => (
                <Row
                  key={session.id}
                  isMarked
                  title={`${session.section.name}, ${session.section.courseTitle}`}
                  detail={`${whenText(session)}. ${session.counts.present + session.counts.late} of ${session.studentCount} are here`}
                  end={<MainLink to={projectorPath(session.id)}>Show QR code</MainLink>}
                />
              ))}
            </RowList>
          </div>
        </Card>
      )}
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card labelledBy="start-title">
          <CardTitle id="start-title">Start a class</CardTitle>
          <div className="mt-5">{renderStart()}</div>
        </Card>
        <Card labelledBy="recent-title">
          <CardTitle id="recent-title">Recent classes</CardTitle>
          <div className="mt-3">
            {sessions.isPending ? (
              <LoadingRows rows={4} />
            ) : sessions.isError ? (
              <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
            ) : (
              <RecentList sessions={sessions.data.filter((item) => item.status === 'closed')} />
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
