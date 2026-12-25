import { useDroppable } from '@dnd-kit/core';
import { Ban, Check } from 'lucide-react';
import type { SlotCheck } from '@ums/shared';
import { cx } from '@/lib/cx';

interface DropSlotProps {
  id: string;
  time: string;
  /** Set only while a class looks for a place. */
  check: SlotCheck | undefined;
  roomName: string | undefined;
  onChoose: () => void;
}

/** One free or blocked slot. It takes a dropped card, and also a click or the Enter key. */
export function DropSlot({ id, time, check, roomName, onChoose }: DropSlotProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  if (!check) {
    return <div ref={setNodeRef} className="h-full rounded-control border border-line/70 bg-canvas/50" />;
  }
  const { problem } = check;
  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-disabled={problem ? true : undefined}
      aria-label={problem ? `${time}. Blocked. ${problem.message}` : `${time}. Free in ${roomName}. Place here`}
      title={problem?.message}
      onClick={onChoose}
      className={cx(
        'flex h-full w-full flex-col items-center justify-center gap-1 rounded-control border-2 px-2 text-center text-[13px] leading-tight font-bold transition',
        problem
          ? 'border-crimson/30 bg-crimson/7 text-crimson-dark'
          : 'border-dashed border-positive bg-positive/10 text-positive hover:bg-positive/20',
        isOver && (problem ? 'border-crimson bg-crimson/15' : 'border-solid bg-positive/25'),
      )}
    >
      {problem ? <Ban size={17} aria-hidden /> : <Check size={17} strokeWidth={3} aria-hidden />}
      {problem ? problem.short : 'Free'}
      {!problem && <span className="font-semibold">{roomName}</span>}
    </button>
  );
}
