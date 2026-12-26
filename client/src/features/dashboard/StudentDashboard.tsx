import { useQuery } from '@tanstack/react-query';
import { MAX_GRADE_POINT, type AcademicSummaryDto, type RegistrationDto } from '@ums/shared';
import { Banner, BannerFacts } from '@/components/layout/Banner';
import { MainLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { CourseBars } from '@/features/attendance/CourseBars';
import { useOwnAttendance } from '@/features/attendance/queries';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { useAdmitCard } from '@/features/documents/queries';
import { NoticesCard } from '@/features/notices/NewsCards';
import { api } from '@/lib/api';
import { windowText } from '@/lib/registrationWindow';
import { DocumentsCard } from './DocumentsCard';
import { CardLink, DayCard, WeekCard } from './RoutineCards';
import { TrendChart } from './TrendChart';

const useSummary = () =>
  useQuery({ queryKey: ['results', 'summary'], queryFn: () => api<AcademicSummaryDto>('/results/summary') });
const useRegistration = () =>
  useQuery({ queryKey: ['registration'], queryFn: () => api<RegistrationDto>('/registration') });

function StudentBanner() {
  const { student } = useCurrentUser();
  const summary = useSummary();
  const registration = useRegistration();
  const admitCard = useAdmitCard();
  const { data } = summary;
  const missing = (query: { isError: boolean }) => (query.isError ? 'Not available' : 'Loading');
  return (
    <Banner
      title={student!.name}
      detail={[student!.program.label, data && `Batch ${data.batch}`].filter(Boolean).join(', ')}
    >
      <BannerFacts
        facts={[
          ['Student ID', student!.studentId],
          ['CGPA', data ? (data.cgpa?.toFixed(2) ?? 'No results yet') : missing(summary)],
          ['Completed credits', data ? `${data.completedCredits} of ${data.totalCredits}` : missing(summary)],
          ['Registered this semester', registration.data ? `${registration.data.credits.used} credits` : missing(registration)],
          ['Dues', admitCard.data ? (admitCard.data.duesCleared ? 'Cleared' : 'Not cleared') : missing(admitCard)],
        ]}
      />
    </Banner>
  );
}

function CgpaCard() {
  const query = useSummary();

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={3} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semesters } = query.data;
    if (semesters.length === 0) {
      return <EmptyState title="No results yet">Your CGPA appears after the first published results.</EmptyState>;
    }
    return (
      <TrendChart
        points={semesters.map(({ name, cgpa }) => ({ label: name, value: cgpa }))}
        max={MAX_GRADE_POINT}
        format={(value) => value.toFixed(2)}
        summary={`CGPA by semester: ${semesters.map(({ name, cgpa }) => `${name} ${cgpa.toFixed(2)}`).join(', ')}`}
      />
    );
  }

  return (
    <Card labelledBy="cgpa-title">
      <CardTitle id="cgpa-title">CGPA trend</CardTitle>
      <div className="mt-4">{renderContent()}</div>
    </Card>
  );
}

function AttendanceCard() {
  const query = useOwnAttendance();

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={3} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.length === 0) return <p>Your courses appear here after you register.</p>;
    return <CourseBars courses={query.data} />;
  }

  return (
    <Card labelledBy="attendance-title">
      <CardTitle id="attendance-title" action={<CardLink to="/app/attendance">See all classes</CardLink>}>
        Attendance
      </CardTitle>
      <div className="mt-4">{renderContent()}</div>
    </Card>
  );
}

function SemesterCard() {
  const query = useRegistration();

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={4} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semester, credits, courses, window } = query.data;
    if (!semester) return <EmptyState title="No semester is active" />;
    const registered = courses.flatMap((course) =>
      course.sections.filter((section) => section.isRegistered).map((section) => ({ course, section })),
    );
    return (
      <>
        {registered.length === 0 ? (
          <p>You have not registered any course yet.</p>
        ) : (
          <RowList>
            {registered.map(({ course, section }) => (
              <Row
                key={section.id}
                title={course.title}
                detail={`${course.label} ${section.label}, ${section.teacher}`}
                end={<span className="text-[13px] font-semibold text-navy tabular-nums">{course.credits} credits</span>}
              />
            ))}
          </RowList>
        )}
        <p className="mt-4 flex justify-between gap-3 text-sm font-semibold text-navy">
          <span>Credits</span>
          <span className="tabular-nums">
            {credits.used} of {credits.max}
          </span>
        </p>
        <ProgressBar value={credits.used} max={credits.max} className="mt-[7px]" />
        <p className="mt-4 mb-5 text-[13px] font-semibold tabular-nums">{windowText(window)}.</p>
        <MainLink to="/app/registration">Go to registration</MainLink>
      </>
    );
  }

  return (
    <Card labelledBy="semester-title">
      <CardTitle id="semester-title">This semester</CardTitle>
      <div className="mt-4">{renderContent()}</div>
    </Card>
  );
}

/** Answers "where do I go next". */
export function StudentDashboard() {
  const { student } = useCurrentUser();
  if (!student) return <EmptyState title="This account has no student record">Contact the administrator.</EmptyState>;
  return (
    <>
      <StudentBanner />
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-[22px]">
          <DayCard />
          <CgpaCard />
          <NoticesCard />
        </div>
        <div className="space-y-[22px]">
          <AttendanceCard />
          <DocumentsCard />
          <SemesterCard />
          <WeekCard />
        </div>
      </div>
    </>
  );
}
