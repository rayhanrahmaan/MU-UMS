import { useQuery } from '@tanstack/react-query';
import type { RegistrationDto } from '@ums/shared';
import { Banner, BannerFacts } from '@/components/layout/Banner';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { CreditMeter } from '@/features/registration/CreditMeter';
import { api } from '@/lib/api';
import { windowLabels, windowText } from '@/lib/registrationWindow';
import { CardLink, NextClassCard, StudentDayCard } from './RoutineCards';

function CoursesCard() {
  const query = useQuery({ queryKey: ['registration'], queryFn: () => api<RegistrationDto>('/registration') });

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={3} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semester, credits, courses, window } = query.data;
    if (!semester) return <EmptyState title="No semester is active" />;
    const registered = courses.flatMap((course) =>
      course.sections.filter((section) => section.isRegistered).map((section) => ({ course, section })),
    );
    return (
      <>
        <CreditMeter used={credits.used} max={credits.max} extra={0} />
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={windowLabels[window.state].tone}>{windowLabels[window.state].label}</Badge>
          {windowText(window)}
        </p>
        {registered.length === 0 ? (
          <p className="mt-5 font-semibold text-navy">You have not registered any course yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {registered.map(({ course, section }) => (
              <li key={section.id} className="flex items-start justify-between gap-4 py-3 last:pb-0">
                <div className="min-w-0">
                  <p className="font-bold text-navy">
                    {course.label} {section.label}
                  </p>
                  <p className="text-sm">{course.title}</p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-navy tabular-nums">{course.credits} credits</span>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <Card labelledBy="courses-title">
      <CardTitle id="courses-title" action={<CardLink to="/app/registration">Go to registration</CardLink>}>
        My courses
      </CardTitle>
      <div className="mt-5">{renderContent()}</div>
    </Card>
  );
}

/** Answers "where do I go next". */
export function StudentDashboard() {
  const { student } = useCurrentUser();
  if (!student) return <EmptyState title="This account has no student record">Contact the administrator.</EmptyState>;

  return (
    <>
      <Banner title={student.name}>
        <p className="mt-1.5 text-xl font-bold tabular-nums">{student.studentId}</p>
        <BannerFacts
          facts={[
            ['Program', student.program.label],
            ['Cohort', student.cohort.label],
          ]}
        />
      </Banner>
      {/* On a phone the next class comes first, then the day and the courses. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-2">
          <NextClassCard />
        </div>
        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <StudentDayCard />
        </div>
        <div className="lg:col-start-2">
          <CoursesCard />
        </div>
      </div>
    </>
  );
}
