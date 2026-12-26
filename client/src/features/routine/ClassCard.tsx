import { useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Ban, Lock, LockOpen } from 'lucide-react';
import type { BoardSection, CourseMeeting, MovingClass } from '@ums/shared';
import { cx } from '@/lib/cx';
import { cardDomId, useSettle, type Settle } from './settle';

interface CardFaceProps {
  section: BoardSection;
  meeting: CourseMeeting;
  roomName?: string;
  isLocked?: boolean;
  /** Replaces the details while another class looks for a place. */
  note?: { text: string; isGood: boolean };
}

/** Lab and theory differ by the edge colour and by the word "Lab". */
export function CardFace({ section, meeting, roomName, isLocked, note }: CardFaceProps) {
  return (
    <>
      <span
        aria-hidden
        className={cx('absolute inset-y-0 left-0 w-1.5', meeting.kind === 'lab' ? 'bg-navy' : 'bg-royal')}
      />
      <span className="flex items-start justify-between gap-1">
        <span className="font-extrabold text-navy">{section.name}</span>
        {isLocked && <Lock size={14} className="mt-0.5 shrink-0 text-navy" aria-label="Locked" />}
      </span>
      {note ? (
        <span
          className={cx(
            'mt-1 flex items-start gap-1 text-[13px] leading-tight font-bold',
            note.isGood ? 'text-positive' : 'text-crimson-dark',
          )}
        >
          {!note.isGood && <Ban size={14} className="mt-px shrink-0" aria-hidden />}
          {note.text}
        </span>
      ) : (
        <>
          <span className="mt-0.5 line-clamp-2 text-[13px] leading-tight">{section.courseTitle}</span>
          <span className="mt-1.5 block truncate text-[13px] font-semibold text-navy">{section.teacher.name}</span>
          <span className="block truncate text-[13px]">
            {roomName ?? `${meeting.length > 1 ? `${meeting.length} periods` : '1 period'}`}
            {meeting.kind === 'lab' && ', lab'}
          </span>
        </>
      )}
    </>
  );
}

export const cardClass =
  'relative block w-full overflow-hidden rounded-control border py-2.5 pr-2.5 pl-4 text-left transition';

interface ClassCardProps extends CardFaceProps {
  id: string;
  moving: MovingClass;
  settle: Settle | null;
  isSelected: boolean;
  isReadOnly?: boolean;
  /** True while the server has not confirmed the class yet. */
  isPending?: boolean;
  isTall?: boolean;
  onSelect: () => void;
}

export function ClassCard({
  id,
  moving,
  settle,
  isSelected,
  isReadOnly,
  isPending,
  isTall,
  onSelect,
  ...face
}: ClassCardProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id,
    data: { moving },
    disabled: isReadOnly || isPending || face.isLocked,
  });
  useSettle(ref, id, settle);
  const { section, roomName, note } = face;

  return (
    <button
      ref={(node) => {
        ref.current = node;
        setNodeRef(node);
      }}
      {...listeners}
      id={cardDomId(id)}
      type="button"
      disabled={isReadOnly || isPending}
      aria-pressed={isReadOnly ? undefined : isSelected}
      aria-label={[section.name, section.courseTitle, section.teacher.name, roomName, note?.text].filter(Boolean).join(', ')}
      onClick={onSelect}
      className={cx(
        cardClass,
        isTall && 'h-full',
        !isReadOnly && !face.isLocked && 'active:cursor-grabbing',
        !isReadOnly && 'hover:border-royal hover:shadow-soft',
        isSelected && 'ring-2 ring-royal',
        note
          ? note.isGood
            ? 'border-positive bg-[#eaf5ee]'
            : 'border-crimson/50 bg-[#fdeeef]'
          : cx('bg-[#f3f6ff]', isSelected ? 'border-royal' : 'border-transparent'),
        isDragging && 'opacity-35',
        isPending && 'opacity-70',
        isReadOnly && 'disabled:cursor-default',
      )}
    >
      <CardFace {...face} />
    </button>
  );
}

export const LockIcon = ({ isLocked }: { isLocked: boolean }) =>
  isLocked ? <LockOpen size={16} aria-hidden /> : <Lock size={16} aria-hidden />;
