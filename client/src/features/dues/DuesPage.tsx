import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History } from 'lucide-react';
import type { DuesState, DuesStudentDto, Page, Ref } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { DuesHistoryDialog } from './DuesHistoryDialog';

/** The server takes at most this many students in one change. */
const MAX_SELECTED = 200;
const PAGE_SIZE = 25;
const checkbox = 'size-5 shrink-0 accent-navy';

const changeDues = (students: string[], isCleared: boolean) =>
  api<{ changed: number }>('/dues', { method: 'POST', body: { students, isCleared } });

export function DuesPage() {
  const client = useQueryClient();
  const showToast = useToast();
  const [search, setSearch] = useState('');
  const [cohort, setCohort] = useState('');
  const [state, setState] = useState<DuesState | ''>('');
  const [page, setPage] = useState(1);
  /** Stays while you turn pages, and is emptied when a filter changes. */
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState<{ isCleared: boolean } | null>(null);
  const [showsHistory, setShowsHistory] = useState(false);

  const cohorts = useQuery({
    queryKey: ['options', '/academics/cohorts/options'],
    queryFn: () => api<Ref[]>('/academics/cohorts/options'),
  });
  const query = useQuery({
    queryKey: ['dues', 'list', { search, cohort, state, page }],
    queryFn: () =>
      api<Page<DuesStudentDto>>('/dues', {
        query: { search, cohort: cohort || undefined, state: state || undefined, page, pageSize: PAGE_SIZE },
      }),
    placeholderData: keepPreviousData,
  });

  const restart = () => {
    setPage(1);
    setSelected(new Set());
  };
  const handleSearch = useCallback((text: string) => {
    setSearch(text);
    setPage(1);
    setSelected(new Set());
  }, []);
  const refresh = () => client.invalidateQueries({ queryKey: ['dues'] });

  const changeOne = useMutation({
    mutationFn: ({ student, isCleared }: { student: DuesStudentDto; isCleared: boolean }) =>
      changeDues([student.id], isCleared),
    onSuccess: async (_data, { student, isCleared }) => {
      await refresh();
      showToast(`Dues of ${student.name}: ${isCleared ? 'cleared' : 'not cleared'}`);
    },
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  const select = (ids: string[], isOn: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (!isOn) next.delete(id);
        else if (next.size < MAX_SELECTED) next.add(id);
      }
      return next;
    });

  const columns: Column<DuesStudentDto>[] = [
    {
      header: 'Student',
      cell: (row) => (
        <label className="flex min-h-9 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={selected.has(row.id)}
            onChange={(event) => select([row.id], event.target.checked)}
            className={checkbox}
          />
          {row.name}
        </label>
      ),
    },
    { header: 'Student ID', cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.studentId}</span> },
    { header: 'Batch-Section', cell: (row) => row.cohort },
    {
      header: 'Dues',
      cell: (row) =>
        row.duesCleared ? <Badge tone="positive">Cleared</Badge> : <Badge tone="caution">Not cleared</Badge>,
    },
  ];

  function renderRows() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { items } = query.data;
    if (items.length === 0) return <EmptyState title="No student matches this choice" />;
    const ids = items.map((item) => item.id);
    const count = selected.size;
    return (
      <>
        <div className="mb-4 flex min-h-11 flex-wrap items-center gap-x-5 gap-y-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold text-navy md:pl-4">
            <input
              type="checkbox"
              checked={ids.every((id) => selected.has(id))}
              onChange={(event) => select(ids, event.target.checked)}
              className={checkbox}
            />
            Select this page
          </label>
          {count > 0 && (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <span role="status" className="mr-2 font-bold text-navy tabular-nums">
                {count} selected
              </span>
              <Button variant="soft" onClick={() => setConfirming({ isCleared: true })}>
                Mark as cleared
              </Button>
              <Button variant="danger" onClick={() => setConfirming({ isCleared: false })}>
                Mark as not cleared
              </Button>
            </div>
          )}
        </div>
        <DataTable
          caption="Dues of students"
          columns={columns}
          rows={items}
          rowKey={(row) => row.id}
          actions={(row) => (
            <Button
              variant={row.duesCleared ? 'danger' : 'soft'}
              size="sm"
              disabled={changeOne.isPending}
              onClick={() => changeOne.mutate({ student: row, isCleared: !row.duesCleared })}
            >
              {row.duesCleared ? 'Not cleared' : 'Clear dues'}
              <span className="sr-only">: {row.name}</span>
            </Button>
          )}
        />
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dues"
        description="A student can open the admit card only after the dues are cleared. Every change is logged."
        actions={
          <Button variant="secondary" onClick={() => setShowsHistory(true)}>
            <History size={18} aria-hidden /> Changes
          </Button>
        }
      />
      <Card>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput label="Search name or student ID" onSearch={handleSearch} />
          <Select
            aria-label="Batch-Section"
            value={cohort}
            onChange={(event) => {
              setCohort(event.target.value);
              restart();
            }}
            className="sm:w-52"
          >
            <option value="">All Batch-Sections</option>
            {cohorts.data?.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Dues"
            value={state}
            onChange={(event) => {
              setState(event.target.value as DuesState | '');
              restart();
            }}
            className="sm:w-44"
          >
            <option value="">All students</option>
            <option value="due">Not cleared</option>
            <option value="cleared">Cleared</option>
          </Select>
        </div>
        {renderRows()}
      </Card>
      {confirming && (
        <ConfirmDialog
          title={confirming.isCleared ? 'Clear these dues?' : 'Mark these dues as not cleared?'}
          confirmLabel={confirming.isCleared ? 'Mark as cleared' : 'Mark as not cleared'}
          busyLabel="Saving"
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            const { changed } = await changeDues([...selected], confirming.isCleared);
            await refresh();
            setSelected(new Set());
            showToast(
              changed === 0
                ? 'Nothing changed. The students had this state already'
                : `Dues changed for ${changed} ${changed === 1 ? 'student' : 'students'}`,
            );
          }}
        >
          <p>
            This changes {selected.size} {selected.size === 1 ? 'student' : 'students'}. Their admit cards{' '}
            {confirming.isCleared ? 'open' : 'lock'} at once.
          </p>
        </ConfirmDialog>
      )}
      {showsHistory && <DuesHistoryDialog onClose={() => setShowsHistory(false)} />}
    </>
  );
}
