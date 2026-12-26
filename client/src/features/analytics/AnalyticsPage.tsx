import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { passRate, type AnalyticsDto, type Ref } from '@ums/shared';
import { Banner, BannerFacts } from '@/components/layout/Banner';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Field';
import { CardTitle } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { WeekTrend } from '@/features/attendance/WeekTrend';
import { CardNote } from '@/features/dashboard/RoutineCards';
import { api } from '@/lib/api';
import { cx } from '@/lib/cx';
import { useSemesterOptions } from '@/lib/semester';
import { usePageTitle } from '@/lib/usePageTitle';
import { CourseList } from './CourseList';
import { GradeSpread } from './GradeSpread';

const useDepartments = () =>
  useQuery({
    queryKey: ['options', '/academics/departments/options'],
    queryFn: () => api<Ref[]>('/academics/departments/options'),
  });

/** Below this pass rate the bar of a course is red. */
const LOW_PASS_RATE = 60;

function Summary({ data }: { data: AnalyticsDto | undefined }) {
  if (!data?.semester) return <Banner title="Analytics" detail="Results count only after they are published." />;
  const { semester, results, attendance, seats, sectionCount, publishedCount } = data;
  const taken = seats.reduce((sum, item) => sum + item.taken, 0);
  const places = seats.reduce((sum, item) => sum + item.seats, 0);
  const rate = passRate(results);
  return (
    <Banner
      title="Analytics"
      detail={`${semester.label}. Results of ${publishedCount} of ${sectionCount} sections are published.`}
    >
      <BannerFacts
        facts={[
          ['Pass rate', rate === null ? 'No results yet' : `${rate}%`],
          ['Average attendance', attendance.percent === null ? 'No classes yet' : `${attendance.percent}%`],
          ['Seats filled', places === 0 ? 'No sections yet' : `${taken} of ${places}`],
        ]}
      />
    </Banner>
  );
}

function Charts({ data }: { data: AnalyticsDto }) {
  const { results, grades, courses, attendance, seats } = data;
  const noResults = (
    <EmptyState title="No published results">The numbers start with the first section that is published.</EmptyState>
  );
  return (
    <>
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-[22px]">
          <Card labelledBy="grades-title">
            <CardTitle
              id="grades-title"
              action={results.graded > 0 && <CardNote>{results.graded} published grades</CardNote>}
            >
              Grade spread
            </CardTitle>
            <div className="mt-5">{results.graded === 0 ? noResults : <GradeSpread grades={grades} />}</div>
          </Card>
          <Card labelledBy="attendance-title">
            <CardTitle id="attendance-title">Attendance by week</CardTitle>
            <div className="mt-4">
              <WeekTrend weeks={attendance.weeks} />
            </div>
          </Card>
        </div>
        <div className="space-y-[22px]">
          <Card labelledBy="pass-title">
            <CardTitle id="pass-title" action={courses.length > 0 && <CardNote>Lowest first</CardNote>}>
              Pass rate by course
            </CardTitle>
            <div className="mt-4">
              {courses.length === 0 ? (
                noResults
              ) : (
                <CourseList
                  rows={courses.map((item) => ({
                    code: item.code,
                    title: item.title,
                    value: item.passed,
                    max: item.graded,
                    text: `${passRate(item)}%, ${item.passed} of ${item.graded}`,
                    isProblem: passRate(item)! < LOW_PASS_RATE,
                  }))}
                />
              )}
            </div>
          </Card>
          <Card labelledBy="seats-title">
            <CardTitle id="seats-title" action={seats.length > 0 && <CardNote>Fullest first</CardNote>}>
              Seats filled
            </CardTitle>
            <div className="mt-4">
              {seats.length === 0 ? (
                <EmptyState title="No sections yet" />
              ) : (
                <CourseList
                  rows={seats.map((item) => ({
                    code: item.code,
                    title: item.title,
                    value: item.taken,
                    max: item.seats,
                    text: item.taken >= item.seats ? `Full, ${item.taken} of ${item.seats}` : `${item.taken} of ${item.seats}`,
                    isProblem: item.taken >= item.seats,
                  }))}
                />
              )}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export function AnalyticsPage() {
  usePageTitle('Analytics');
  const [semester, setSemester] = useState('');
  const [department, setDepartment] = useState('');
  const semesters = useSemesterOptions();
  const departments = useDepartments();
  const query = useQuery({
    queryKey: ['analytics', { semester, department }],
    queryFn: () =>
      api<AnalyticsDto>('/analytics', {
        query: { semester: semester || undefined, department: department || undefined },
      }),
    placeholderData: keepPreviousData,
  });

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={6} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (!query.data.semester) {
      return (
        <Card>
          <EmptyState title="No semester is active">Choose a semester above.</EmptyState>
        </Card>
      );
    }
    return (
      <div aria-busy={query.isPlaceholderData} className={cx('transition', query.isPlaceholderData && 'opacity-60')}>
        <Charts data={query.data} />
      </div>
    );
  }

  return (
    <>
      <Summary data={query.data} />
      <div className="mb-[22px] flex flex-col gap-3 sm:flex-row">
        <Select
          aria-label="Semester"
          value={semester || (query.data?.semester?.id ?? '')}
          onChange={(event) => setSemester(event.target.value)}
          className="sm:w-52"
        >
          {!query.data?.semester && <option value="">Choose a semester</option>}
          {semesters.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Department"
          value={department}
          onChange={(event) => setDepartment(event.target.value)}
          className="sm:w-80"
        >
          <option value="">All departments</option>
          {departments.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
      </div>
      {renderContent()}
    </>
  );
}
