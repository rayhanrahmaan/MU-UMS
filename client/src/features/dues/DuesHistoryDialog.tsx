import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AuditEntryDto, Page } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Pagination } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';
import { formatMoment } from '@/lib/format';

/** Who changed the dues of which student, newest first. */
export function DuesHistoryDialog({ onClose }: { onClose: () => void }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['dues', 'changes', page],
    queryFn: () => api<Page<AuditEntryDto>>('/dues/changes', { query: { page } }),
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
          {query.data.items.map(({ id, student, after, actor, at }) => (
            <Row
              key={id}
              title={student?.name ?? 'Student'}
              detail={
                <span className="tabular-nums">
                  {student && `${student.studentId}, `}
                  {actor}, {formatMoment(at)}
                </span>
              }
              end={
                after === 'cleared' ? (
                  <Badge tone="positive">Changed to cleared</Badge>
                ) : (
                  <Badge tone="caution">Changed to not cleared</Badge>
                )
              }
            />
          ))}
        </RowList>
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <Modal title="Changes of dues" onClose={onClose} isWide>
      {renderContent()}
    </Modal>
  );
}
