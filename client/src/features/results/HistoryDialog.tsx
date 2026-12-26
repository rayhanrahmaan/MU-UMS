import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AuditEntryDto, AuditValue, Page, ResultStatus } from '@ums/shared';
import { Pagination } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';
import { formatMoment } from '@/lib/format';
import { resultLabels } from './ResultStatus';

function textOf(value: AuditValue, isStatus: boolean): string {
  if (value === null) return 'empty';
  return isStatus ? resultLabels[value as ResultStatus].label.toLowerCase() : String(value);
}

/** Who changed which mark, from what and to what. */
export function HistoryDialog({ sectionId, onClose }: { sectionId: string; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['results', 'changes', sectionId, page],
    queryFn: () => api<Page<AuditEntryDto>>(`/results/sections/${sectionId}/changes`, { query: { page } }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) return <EmptyState title="Nothing has changed yet" />;
    return (
      <>
        <RowList>
          {query.data.items.map(({ id, action, student, part, before, after, actor, at }) => {
            const isStatus = action === 'results.status';
            return (
              <Row
                key={id}
                title={isStatus ? 'Status of the results' : `${student?.name ?? 'Student'}, ${part}`}
                detail={
                  <span className="tabular-nums">
                    {student && `${student.studentId}, `}
                    {actor}, {formatMoment(at)}
                  </span>
                }
                end={
                  <span className="font-bold text-navy tabular-nums">
                    {textOf(before, isStatus)} to {textOf(after, isStatus)}
                  </span>
                }
              />
            );
          })}
        </RowList>
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <Modal title="Changes" onClose={onClose} isWide>
      {renderContent()}
    </Modal>
  );
}
