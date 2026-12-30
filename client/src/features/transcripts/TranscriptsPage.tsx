import { useCallback, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Page, TranscriptDto, TranscriptStudent } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';
import { formatMoment } from '@/lib/format';
import { transcriptLabels } from './transcriptView';

const studentColumns: Column<TranscriptStudent>[] = [
  { header: 'Student', cell: (row) => row.name },
  { header: 'Student ID', cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.studentId}</span> },
  { header: 'Batch-Section', cell: (row) => row.cohort },
  { header: 'Valid transcript', cell: (row) => <span className="tabular-nums">{row.validSerial ?? 'None'}</span> },
];

const transcriptColumns: Column<TranscriptDto>[] = [
  { header: 'Serial', cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.serial}</span> },
  { header: 'Student', cell: (row) => row.student.name },
  {
    header: 'Student ID',
    cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.student.studentId}</span>,
  },
  { header: 'Issued', cell: (row) => <span className="tabular-nums">{formatMoment(row.issuedAt)}</span> },
  {
    header: 'Status',
    cell: (row) => <Badge tone={transcriptLabels[row.status].tone}>{transcriptLabels[row.status].label}</Badge>,
  },
];

function StudentMatches({ search }: { search: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['transcripts', 'students', search, page],
    queryFn: () => api<Page<TranscriptStudent>>('/transcripts/students', { query: { search, page } }),
    placeholderData: keepPreviousData,
  });
  if (query.isPending) return <LoadingRows />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data.items.length === 0) return <EmptyState title={`No student matches "${search}"`} />;
  return (
    <>
      <DataTable
        caption="Students"
        columns={studentColumns}
        rows={query.data.items}
        rowKey={(row) => row.id}
        actions={(row) => (
          <SoftLink to={`/app/transcripts/${row.id}`} about={row.name}>
            Open
          </SoftLink>
        )}
      />
      <Pagination data={query.data} onChange={setPage} />
    </>
  );
}

function NewestTranscripts() {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['transcripts', 'list', page],
    queryFn: () => api<Page<TranscriptDto>>('/transcripts', { query: { page } }),
    placeholderData: keepPreviousData,
  });
  if (query.isPending) return <LoadingRows />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data.items.length === 0) {
    return <EmptyState title="No transcript is issued yet">Search a student to issue the first one.</EmptyState>;
  }
  return (
    <>
      <DataTable
        caption="Issued transcripts"
        columns={transcriptColumns}
        rows={query.data.items}
        rowKey={(row) => row.id}
        actions={(row) => (
          <SoftLink to={`/app/transcripts/${row.student.id}`} about={row.serial}>
            Open
          </SoftLink>
        )}
      />
      <Pagination data={query.data} onChange={setPage} />
    </>
  );
}

export function TranscriptsPage() {
  const [search, setSearch] = useState('');
  const handleSearch = useCallback((text: string) => setSearch(text), []);
  return (
    <>
      <PageHeader title="Transcripts" description="Search a student, check the preview and issue the transcript." />
      <Card labelledBy="list-title">
        <SearchInput label="Search name or student ID" onSearch={handleSearch} />
        <div className="mt-6 mb-5">
          <CardTitle id="list-title">{search ? 'Students' : 'Newest transcripts'}</CardTitle>
        </div>
        {search ? <StudentMatches key={search} search={search} /> : <NewestTranscripts />}
      </Card>
    </>
  );
}
