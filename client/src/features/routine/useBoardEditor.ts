import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { RoutineBoardDto } from '@ums/shared';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { currentPlace, type Settle } from './settle';

export const boardKey = (id: string) => ['routine', 'board', id];
export const isPendingEntry = (id: string) => id.startsWith('new-');

interface Change {
  /** The card to animate, as it is called after the change. */
  movedId?: string;
  /** What the card is called when the change fails and it goes back. */
  returnId?: string;
  from?: Settle['from'] | null;
  /** Shows the result before the server answers. */
  apply: (board: RoutineBoardDto) => RoutineBoardDto;
  request: () => Promise<RoutineBoardDto>;
}

/**
 * Keeps the board on the screen in step with the server. A change shows at once.
 * Requests run one after another, and a failed change puts the card back in its old place.
 */
export function useBoardEditor(initial: RoutineBoardDto) {
  const [board, setBoard] = useState(initial);
  const [settle, setSettle] = useState<Settle | null>(null);
  const saved = useRef(initial);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);
  const client = useQueryClient();
  const showToast = useToast();
  const { id } = initial.routine;

  const keep = useCallback(
    (next: RoutineBoardDto) => {
      saved.current = next;
      client.setQueryData(boardKey(id), next);
    },
    [client, id],
  );

  const run = useCallback(
    ({ movedId, returnId, from, apply, request }: Change) => {
      setBoard(apply);
      if (movedId && from) setSettle({ id: movedId, from: { left: from.left, top: from.top } });
      waiting.current += 1;

      queue.current = queue.current.then(async () => {
        try {
          keep(await request());
          waiting.current -= 1;
          if (waiting.current === 0) setBoard(saved.current);
        } catch (error) {
          waiting.current -= 1;
          const place = movedId ? currentPlace(movedId) : null;
          setBoard(saved.current);
          if (returnId && place) setSettle({ id: returnId, from: { left: place.left, top: place.top } });
          showToast(messageOf(error), 'error');
          // Another admin may have changed the routine, so load it again.
          const fresh = await api<RoutineBoardDto>(`/routines/${id}`).catch(() => null);
          if (fresh) {
            keep(fresh);
            if (waiting.current === 0) setBoard(fresh);
          }
        }
      });
    },
    [id, keep, showToast],
  );

  /** Slides a card back to where it is now, after a drop that did nothing. */
  const slideBack = useCallback((cardId: string, from: Settle['from']) => {
    setSettle({ id: cardId, from: { left: from.left, top: from.top } });
  }, []);

  return { board, settle, run, slideBack };
}
