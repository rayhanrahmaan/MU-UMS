import type { SemesterResultDto } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { cx } from '@/lib/cx';
import { useOwnResults } from './queries';

function SemesterCard({ semester, gpa, cgpa, credits, courses }: SemesterResultDto) {
  const id = `semester-${semester.replaceAll(' ', '-')}`;
  return (
    <Card labelledBy={id}>
      <CardTitle
        id={id}
        action={
          <span className="text-sm font-semibold tabular-nums">
            GPA <span className="text-lg font-extrabold text-navy">{gpa?.toFixed(2)}</span>, CGPA{' '}
            <span className="font-extrabold text-navy">{cgpa?.toFixed(2)}</span>
          </span>
        }
      >
        {semester}
      </CardTitle>
      <div className="mt-3">
        <RowList>
          {courses.map((course) => (
            <Row
              key={course.code}
              title={course.title}
              detail={
                <span className="tabular-nums">
                  {course.code}, {course.credits} credits.{' '}
                  {course.marks.map((mark) => `${mark.name} ${mark.score} of ${mark.max}`).join(', ')}
                </span>
              }
              end={
                <span className="flex items-center gap-4 tabular-nums">
                  <span className="text-right text-[13px]">
                    <span className="block font-bold text-navy">{course.total} marks</span>
                    {course.gradePoint.toFixed(2)} points
                  </span>
                  <span
                    className={cx(
                      'grid h-11 min-w-13 place-items-center rounded-[13px] px-2 text-lg font-extrabold',
                      course.gradePoint === 0 ? 'bg-[#fde8e8] text-crimson-dark' : 'bg-sky text-royal-dark',
                    )}
                  >
                    {course.grade}
                  </span>
                </span>
              }
            />
          ))}
        </RowList>
      </div>
      <p className="mt-3 text-[13px] font-semibold tabular-nums">{credits} credits taken</p>
    </Card>
  );
}

/** Published results only. Everything else never leaves the server. */
export function StudentResultsPage() {
  const query = useOwnResults();
  const cgpa = query.data?.[0]?.cgpa;
  return (
    <>
      <PageHeader
        title="Results"
        description={
          cgpa === undefined || cgpa === null
            ? 'Your results appear here once they are published.'
            : `Your CGPA is ${cgpa.toFixed(2)}. For a course that you took again, the best result counts.`
        }
      />
      {query.isPending ? (
        <LoadingRows />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title="No results yet" />
      ) : (
        <div className="space-y-[22px]">
          {query.data.map((item) => (
            <SemesterCard key={item.semester} {...item} />
          ))}
        </div>
      )}
    </>
  );
}
