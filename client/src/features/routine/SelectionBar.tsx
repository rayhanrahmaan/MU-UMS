import { ArrowLeftRight, CircleMinus, X } from 'lucide-react';
import {
  describeTime,
  type BoardEntry,
  type BoardSection,
  type ClashChecker,
  type RoutineBoardDto,
} from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { LockIcon } from './ClassCard';

interface SelectionBarProps {
  board: RoutineBoardDto;
  checker: ClashChecker;
  section: BoardSection;
  /** Null for a class that has no place yet. */
  entry: BoardEntry | null;
  isSwapping: boolean;
  onRoomChange: (roomId: string) => void;
  onLock: () => void;
  onSwap: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Actions for the selected class. It stays at the bottom of the screen. */
export function SelectionBar(props: SelectionBarProps) {
  const { board, checker, section, entry, isSwapping, onRoomChange, onLock, onSwap, onRemove, onClose } = props;

  function help(): string {
    if (isSwapping) return 'Choose the class to swap with. Green classes can change places.';
    if (!entry) return 'Choose a green slot to place this class.';
    if (entry.isLocked) return 'This class is locked and stays where it is.';
    return 'Choose a green slot to move this class.';
  }

  return (
    <section
      aria-label="Selected class"
      className="sticky bottom-4 z-30 mt-5 flex flex-col gap-4 rounded-card border border-line bg-white p-4 shadow-raised lg:flex-row lg:items-center"
    >
      <div className="min-w-0 lg:mr-auto" aria-live="polite">
        <p className="font-bold text-navy">
          {section.name}
          {entry && (
            <span className="font-semibold text-slate tabular-nums">
              , {describeTime(board.week, entry.day, entry.startPeriod, entry.length)}
            </span>
          )}
        </p>
        <p className="text-sm">{help()}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {entry && !isSwapping && (
          <>
            {!entry.isLocked && (
              <>
                <Select
                  aria-label="Room"
                  value={entry.roomId}
                  onChange={(event) => onRoomChange(event.target.value)}
                  className="w-auto max-w-64"
                >
                  {board.rooms.map((room) => {
                    const [problem] = checker.check({ ...entry, entryId: entry.id }, entry, room.id);
                    const isCurrent = room.id === entry.roomId;
                    return (
                      <option key={room.id} value={room.id} disabled={Boolean(problem) && !isCurrent}>
                        {room.name}
                        {problem && !isCurrent && ` (${problem.short.toLowerCase()})`}
                      </option>
                    );
                  })}
                </Select>
                <Button variant="secondary" onClick={onSwap}>
                  <ArrowLeftRight size={16} aria-hidden /> Swap
                </Button>
              </>
            )}
            <Button variant="secondary" onClick={onLock}>
              <LockIcon isLocked={entry.isLocked} /> {entry.isLocked ? 'Unlock' : 'Lock'}
            </Button>
            {!entry.isLocked && (
              <Button variant="quiet" onClick={onRemove}>
                <CircleMinus size={16} aria-hidden /> Take out
              </Button>
            )}
          </>
        )}
        <Button variant="quiet" onClick={onClose}>
          <X size={16} aria-hidden /> {isSwapping ? 'Stop swapping' : 'Clear selection'}
        </Button>
      </div>
    </section>
  );
}
