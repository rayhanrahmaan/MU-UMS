import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { GENERATOR_LIMIT_SECONDS, type GeneratorCheckDto, type GeneratorJobDto } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { MainButton } from '@/components/ui/MainButton';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, FormError, LoadingRows } from '@/components/ui/States';
import { api, messageOf } from '@/lib/api';

interface GenerateDialogProps {
  routineId: string;
  onStarted: (job: GeneratorJobDto) => void;
  onClose: () => void;
}

/** Checks the inputs first and says what cannot work, then starts the generator. */
export function GenerateDialog({ routineId, onStarted, onClose }: GenerateDialogProps) {
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  const check = useQuery({
    queryKey: ['routine', 'generator-check', routineId],
    queryFn: () => api<GeneratorCheckDto>(`/generator/${routineId}/check`),
    staleTime: 0,
    gcTime: 0,
  });

  async function start(acceptProblems: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      onStarted(await api<GeneratorJobDto>(`/generator/${routineId}`, { method: 'POST', body: { acceptProblems } }));
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  function renderContent() {
    if (check.isPending) return <LoadingRows rows={3} />;
    if (check.isError) return <ErrorState error={check.error} onRetry={() => void check.refetch()} />;
    const { classes, locked, movable, problems } = check.data;
    const isBlocked = problems.some((problem) => problem.isBlocking);
    return (
      <>
        {!isBlocked && (
          <p>
            Finds a day, a time and a room for {classes} {classes === 1 ? 'class' : 'classes'} in at most{' '}
            {GENERATOR_LIMIT_SECONDS} seconds.
            {locked > 0 && ` ${locked} locked ${locked === 1 ? 'class stays' : 'classes stay'} where they are.`}
            {movable > 0 && ` ${movable} placed ${movable === 1 ? 'class' : 'classes'} can move.`} Your draft changes only
            when you accept the result.
          </p>
        )}
        {problems.length === 0 ? (
          <p className="mt-4 flex items-start gap-2 font-semibold text-positive">
            <CircleCheck size={20} className="mt-px shrink-0" aria-hidden /> No impossible class found.
          </p>
        ) : (
          <>
            <p className="mt-4 flex items-start gap-2 font-bold text-crimson-dark first:mt-0">
              <TriangleAlert size={20} className="mt-px shrink-0" aria-hidden />
              {isBlocked ? 'Fix this before you start:' : 'Not every class can get a place:'}
            </p>
            <ul className="mt-3 max-h-64 list-disc space-y-1.5 overflow-y-auto pl-5">
              {problems.map(({ message }) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </>
        )}
        {error !== null && (
          <div className="mt-4">
            <FormError>{messageOf(error)}</FormError>
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" size="lg" onClick={onClose}>
            {isBlocked ? 'Close' : 'Cancel'}
          </Button>
          {!isBlocked && (
            <MainButton
              type="button"
              status={isBusy ? 'loading' : 'idle'}
              busyLabel="Starting"
              onClick={() => void start(problems.length > 0)}
              className="sm:w-64"
            >
              {problems.length > 0 ? 'Plan the others' : 'Generate routine'}
            </MainButton>
          )}
        </div>
      </>
    );
  }

  return (
    <Modal title="Generate the routine" onClose={onClose}>
      {renderContent()}
    </Modal>
  );
}
