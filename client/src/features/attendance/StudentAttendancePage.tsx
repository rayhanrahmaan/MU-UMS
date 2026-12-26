import { isLowAttendance, LOW_ATTENDANCE_PERCENT, type CourseAttendance } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { MainLink, SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { formatDay } from '@/lib/format';
import { statusLabels } from './attendanceView';
import { useOwnAttendance } from './queries';

function CourseCard({ section, teacher, counts, percent, classes }: CourseAttendance) {
  const isLow = isLowAttendance(percent);
  return (
    <Card labelledBy={`course-${section.id}`}>
      <CardTitle
        id={`course-${section.id}`}
        action={
          percent !== null && (
            <span className={isLow ? 'text-2xl font-extrabold text-crimson-dark tabular-nums' : 'text-2xl font-extrabold text-navy tabular-nums'}>
              {percent}%
            </span>
          )
        }
      >
        {section.courseTitle}
      </CardTitle>
      <p className="mt-1.5 text-[13px]">
        {section.name}, {teacher}
      </p>
      {percent === null && classes.length === 0 ? (
        <p className="mt-4">No attendance was taken yet.</p>
      ) : (
        <>
          <ProgressBar value={percent ?? 0} max={100} tone={isLow ? 'problem' : 'royal'} className="mt-4" />
          <p className="mt-2.5 text-[13px] font-semibold tabular-nums">
            {counts.present} present, {counts.late} late, {counts.absent} absent
            {counts.excused > 0 && `, ${counts.excused} excused`}
          </p>
          {isLow && (
            <p className="mt-2 text-[13px] font-bold text-crimson-dark">
              Below {LOW_ATTENDANCE_PERCENT}%. Come to the next classes and talk to your teacher.
            </p>
          )}
          <details className="group mt-4">
            <summary className="link-line w-max cursor-pointer list-none text-[13px] font-bold text-royal [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Show all classes</span>
              <span className="hidden group-open:inline">Hide classes</span>
            </summary>
            <div className="mt-2">
              <RowList>
                {classes.map((item) => (
                  <Row
                    key={item.id}
                    title={<span className="tabular-nums">{formatDay(item.date)}</span>}
                    detail={
                      <span className="tabular-nums">
                        {item.start} to {item.end}
                        {item.isExtra && ', extra class'}
                      </span>
                    }
                    end={<Badge tone={statusLabels[item.status].tone}>{statusLabels[item.status].label}</Badge>}
                  />
                ))}
              </RowList>
            </div>
          </details>
        </>
      )}
    </Card>
  );
}

export function StudentAttendancePage() {
  const query = useOwnAttendance();

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.length === 0) {
      return (
        <EmptyState
          title="You have not registered any course yet"
          action={<SoftLink to="/app/registration">Go to registration</SoftLink>}
        />
      );
    }
    return (
      <div className="grid items-start gap-[22px] lg:grid-cols-2">
        {query.data.map((course) => (
          <CourseCard key={course.section.id} {...course} />
        ))}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Attendance"
        description={`You need at least ${LOW_ATTENDANCE_PERCENT}% in every course. Late counts as attended, and an excused class does not count.`}
        actions={<MainLink to="/attend">Scan class code</MainLink>}
      />
      {renderContent()}
    </>
  );
}
