import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import type { PublishCheckDto, RoutineBoardDto } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { MainButton } from '@/components/ui/MainButton';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, FormError, LoadingRows } from '@/components/ui/States';
import { api, messageOf } from '@/lib/api';

interface PublishDialogProps {
  routineId: string;
  onClose: () => void;
  onPublished: (board: RoutineBoardDto) => void;
}

export function PublishDialog({ routineId, onClose, onPublished }: PublishDialogProps) {
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  const check = useQuery({
    queryKey: ['routine', 'publish-check', routineId],
    queryFn: () => api<PublishCheckDto>(`/routines/${routineId}/publish-check`),
    staleTime: 0,
    gcTime: 0,
  });

  async function publish(acceptUnplaced: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      onPublished(
        await api<RoutineBoardDto>(`/routines/${routineId}/publish`, { method: 'POST', body: { acceptUnplaced } }),
      );
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  function renderContent() {
    if (check.isPending) return <LoadingRows rows={2} />;
    if (check.isError) return <ErrorState error={check.error} onRetry={() => void check.refetch()} />;
    const { clashes, unplaced, studentsWithClash } = check.data;
    if (clashes.length > 0) {
      return (
        <>
          <FormError>Solve these clashes before you publish.</FormError>
          <ul className="mt-4 max-h-72 list-disc space-y-1.5 overflow-y-auto pl-5">
            {clashes.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </>
      );
    }
    return (
      <>
        <p>Students and teachers will see this routine at once. The current live routine moves to the archive.</p>
        <p className="mt-4 flex items-start gap-2 font-semibold text-positive">
          <CircleCheck size={20} className="mt-px shrink-0" aria-hidden /> No clashes found.
        </p>
        {unplaced > 0 && (
          <p className="mt-2 flex items-start gap-2 font-semibold text-caution">
            <TriangleAlert size={20} className="mt-px shrink-0" aria-hidden />
            {unplaced} {unplaced === 1 ? 'class has' : 'classes have'} no place yet and will not appear.
          </p>
        )}
        {studentsWithClash > 0 && (
          <p className="mt-2 flex items-start gap-2 font-semibold text-caution">
            <TriangleAlert size={20} className="mt-px shrink-0" aria-hidden />
            {studentsWithClash} registered {studentsWithClash === 1 ? 'student' : 'students'} would have two classes at
            the same time.
          </p>
        )}
        {error !== null && (
          <div className="mt-4">
            <FormError>{messageOf(error)}</FormError>
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <MainButton
            type="button"
            status={isBusy ? 'loading' : 'idle'}
            busyLabel="Publishing"
            onClick={() => void publish(unplaced > 0)}
            className="sm:w-64"
          >
            {unplaced > 0 ? 'Publish anyway' : 'Publish routine'}
          </MainButton>
        </div>
      </>
    );
  }

  return (
    <Modal title="Publish this routine?" onClose={onClose}>
      {renderContent()}
    </Modal>
  );
}
