import { useState } from 'react';
import { RESULT_STATUSES, type ResultStatus, type SectionResultDto } from '@ums/shared';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/Heading';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useSectionResults } from './queries';
import { ResultBadge, resultLabels } from './ResultStatus';

type Filter = ResultStatus | 'all';

const columns: Column<SectionResultDto>[] = [
  { header: 'Section', cell: (row) => <span className="whitespace-nowrap">{row.section.name}</span> },
  { header: 'Course', cell: (row) => row.section.courseTitle },
  { header: 'Teacher', cell: (row) => row.teacher },
  { header: 'Students', cell: (row) => row.studentCount, isNumeric: true },
  {
    header: 'Empty marks',
    cell: (row) => (row.studentCount === 0 ? 'No students' : row.missing === 0 ? 'None' : row.missing),
    isNumeric: true,
  },
  { header: 'Status', cell: (row) => <ResultBadge status={row.status} /> },
];

const actionFor: Partial<Record<ResultStatus, string>> = { submitted: 'Review', approved: 'Publish' };

/** Opens on the results that wait for the admin. */
export function AdminResultsPage() {
  const query = useSectionResults();
  const [chosen, setChosen] = useState<Filter | null>(null);

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.length === 0) return <EmptyState title="The active semester has no sections yet" />;
    const countOf = (status: ResultStatus) => query.data.filter((item) => item.status === status).length;
    const filter =
      chosen ?? (['submitted', 'approved'] as const).find((status) => countOf(status) > 0) ?? 'all';
    const rows = query.data.filter((item) => filter === 'all' || item.status === filter);
    return (
      <Card>
        <SegmentedControl<Filter>
          label="Status"
          value={filter}
          options={[
            { value: 'all', label: `All ${query.data.length}` },
            ...RESULT_STATUSES.map((status) => ({
              value: status,
              label: `${resultLabels[status].label} ${countOf(status)}`,
            })),
          ]}
          onChange={setChosen}
        />
        <div className="mt-6">
          {rows.length === 0 ? (
            <EmptyState title="No results with this status" />
          ) : (
            <DataTable
              caption="Results by section"
              columns={columns}
              rows={rows}
              rowKey={(row) => row.section.id}
              actions={(row) => (
                <SoftLink to={`/app/results/${row.section.id}`} about={row.section.name}>
                  {actionFor[row.status] ?? 'View'}
                </SoftLink>
              )}
            />
          )}
        </div>
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title="Results"
        description="Teachers submit their marks. You approve them, and then publish them for students."
      />
      {renderContent()}
    </>
  );
}
