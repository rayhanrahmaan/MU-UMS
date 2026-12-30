import { useEffect, useState } from 'react';
import { CircleCheck, TriangleAlert, Undo2 } from 'lucide-react';
import { GENERATOR_LIMIT_SECONDS, type GeneratorJobDto, type RoutineBoardDto } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Row, RowList } from '@/components/ui/Row';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { PlanOverview } from './PlanOverview';
import { useReveal } from './useGenerator';

interface GeneratorRunProps {
  board: RoutineBoardDto;
  job: GeneratorJobDto;
  onAccepted: (board: RoutineBoardDto) => void;
  /** The run was cancelled or its result was dropped. */
  onDropped: () => void;
}

/** Seconds since the start. It counts between two events too, and stops with the run. */
function useElapsed({ elapsedMs, status }: GeneratorJobDto) {
  const [now, setNow] = useState(() => Date.now());
  const [base, setBase] = useState({ elapsedMs, at: Date.now() });
  useEffect(() => setBase({ elapsedMs, at: Date.now() }), [elapsedMs]);
  const isRunning = status === 'running';
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [isRunning]);
  const total = isRunning ? base.elapsedMs + Math.max(0, now - base.at) : elapsedMs;
  return Math.min(GENERATOR_LIMIT_SECONDS, total / 1000);
}

/** Replaces the editor while the generator works and until its result is accepted or dropped. */
export function GeneratorRun({ board, job, onAccepted, onDropped }: GeneratorRunProps) {
  const [busy, setBusy] = useState<'accept' | 'drop' | null>(null);
  const showToast = useToast();
  const seconds = useElapsed(job);
  const { shown, isComplete } = useReveal(job.entries);
  const isRunning = job.status === 'running';
  // The result waits until the grid shows the last class.
  const isReady = job.status === 'done' && isComplete;
  const shownCount = shown.filter((entry) => !entry.isLocked).length;

  async function accept() {
    setBusy('accept');
    try {
      onAccepted(await api<RoutineBoardDto>(`/generator/${board.routine.id}/accept`, { method: 'POST' }));
    } catch (error) {
      showToast(messageOf(error), 'error');
      setBusy(null);
    }
  }

  async function drop() {
    setBusy('drop');
    try {
      await api(`/generator/${board.routine.id}`, { method: 'DELETE' });
      onDropped();
    } catch (error) {
      showToast(messageOf(error), 'error');
      setBusy(null);
    }
  }

  function title() {
    if (job.status === 'failed') return 'The generator stopped';
    if (!isReady) return job.phase === 'placing' && isRunning ? 'Placing classes' : 'Improving the plan';
    return job.unplaced.length === 0 ? 'The new plan is complete' : 'The new plan is ready, with open classes';
  }

  const facts: [string, string][] = [
    ['Classes placed', `${isReady ? job.placed : Math.min(shownCount, job.placed)} of ${job.total}`],
    ['Best score', `${job.score} of 100`],
    ['Time used', `${seconds.toFixed(1)} of ${GENERATOR_LIMIT_SECONDS} s`],
  ];

  return (
    <div className="space-y-[22px]">
      <Card labelledBy="run-title">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div role="status">
            <CardTitle id="run-title">{title()}</CardTitle>
          </div>
          <div className="flex flex-wrap gap-3">
            {isReady ? (
              <>
                <Button variant="secondary" isLoading={busy === 'drop'} disabled={busy !== null} onClick={() => void drop()}>
                  <Undo2 size={16} aria-hidden /> Back to the old draft
                </Button>
                <Button isLoading={busy === 'accept'} disabled={busy !== null || job.placed === 0} onClick={() => void accept()}>
                  Use this plan
                </Button>
              </>
            ) : (
              <Button variant="secondary" isLoading={busy === 'drop'} disabled={busy !== null} onClick={() => void drop()}>
                {job.status === 'failed' ? 'Back to the draft' : 'Cancel'}
              </Button>
            )}
          </div>
        </div>
        {job.status === 'failed' ? (
          <p className="mt-4 font-semibold text-crimson-dark">{job.message}</p>
        ) : (
          <>
            <dl className="mt-5 mb-4 flex flex-wrap gap-x-12 gap-y-4">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[13px]">{label}</dt>
                  <dd className="text-[22px] leading-tight font-extrabold text-navy tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <ProgressBar value={Math.min(shownCount, job.total)} max={Math.max(1, job.total)} tone="royal" />
            <p className="mt-3 text-[13px]">
              {isReady
                ? 'Nothing is saved yet. The draft changes when you use this plan. A high score means few gaps and even days.'
                : 'You can keep working in the app. The published routine and locked classes never change.'}
            </p>
          </>
        )}
      </Card>

      {isReady && (
        <Card labelledBy="open-title">
          <CardTitle id="open-title">Without a place</CardTitle>
          {job.unplaced.length === 0 ? (
            <p className="mt-4 flex items-start gap-2 font-semibold text-positive">
              <CircleCheck size={20} className="mt-px shrink-0" aria-hidden /> Every class has a place, without a clash.
            </p>
          ) : (
            <div className="mt-3">
              <RowList>
                {job.unplaced.map((item, index) => (
                  <Row
                    key={`${item.name}-${index}`}
                    icon={TriangleAlert}
                    iconTone="caution"
                    title={`${item.name}, ${item.courseTitle}`}
                    detail={item.reason}
                  />
                ))}
              </RowList>
            </div>
          )}
        </Card>
      )}

      <Card labelledBy="plan-title">
        <CardTitle id="plan-title">All Batch-Sections</CardTitle>
        <div className="mt-5">
          <PlanOverview board={board} entries={shown} />
        </div>
      </Card>
    </div>
  );
}
