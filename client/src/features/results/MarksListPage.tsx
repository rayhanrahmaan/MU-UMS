import type { SectionResultDto } from '@ums/shared';
import { MainLink, SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useSectionResults } from './queries';
import { ResultBadge, resultLabels } from './ResultStatus';

function SectionMarks({ section, status, studentCount, parts, missing }: SectionResultDto) {
  const path = `/app/marks/${section.id}`;
  return (
    <Card labelledBy={`marks-${section.id}`}>
      <CardTitle id={`marks-${section.id}`} action={<ResultBadge status={status} />}>
        {section.name}
      </CardTitle>
      <p className="mt-1.5 text-[13px]">
        {section.courseTitle}
        {section.cohort && `, ${section.cohort}`}. {resultLabels[status].meaning}
      </p>
      <dl className="mt-5 space-y-[15px]">
        {parts.map((part) => (
          <div key={part.name}>
            <div className="flex justify-between gap-3 text-sm font-semibold text-navy">
              <dt>{part.name}</dt>
              <dd className="tabular-nums">
                {part.entered} of {studentCount} entered
              </dd>
            </div>
            <ProgressBar
              value={part.entered}
              max={studentCount}
              tone={studentCount > 0 && part.entered === studentCount ? 'positive' : 'royal'}
              className="mt-[7px]"
            />
          </div>
        ))}
      </dl>
      <div className="mt-6">
        {status === 'draft' ? (
          <MainLink to={path}>{missing === 0 && studentCount > 0 ? 'Check and submit' : 'Enter marks'}</MainLink>
        ) : (
          <SoftLink to={path} about={section.name}>
            View marks
          </SoftLink>
        )}
      </div>
    </Card>
  );
}

/** The sections of a teacher with the progress of each part. */
export function MarksListPage() {
  const query = useSectionResults();
  return (
    <>
      <PageHeader title="Marks entry" description="Enter the marks, then submit each section to the admin." />
      {query.isPending ? (
        <LoadingRows />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title="You have no sections this semester" />
      ) : (
        <div className="grid items-start gap-[22px] lg:grid-cols-2">
          {query.data.map((item) => (
            <SectionMarks key={item.section.id} {...item} />
          ))}
        </div>
      )}
    </>
  );
}
