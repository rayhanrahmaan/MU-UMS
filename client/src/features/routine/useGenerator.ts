import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { BoardEntry, GeneratorJobDto } from '@ums/shared';
import { api } from '@/lib/api';
import { acquireSocket, releaseSocket } from '@/lib/socket';

export const generatorKey = (routineId: string) => ['routine', 'generator', routineId];

/** The run or the result of a draft, with live events. It also comes back after the page is loaded again. */
export function useGeneratorJob(routineId: string | null) {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: generatorKey(routineId ?? ''),
    queryFn: () => api<GeneratorJobDto | null>(`/generator/${routineId}`),
    enabled: routineId !== null,
    staleTime: 0,
    // Finds the result even when the live connection is lost.
    refetchInterval: ({ state }) => (state.data?.status === 'running' ? 3000 : false),
  });
  const job = query.data ?? null;
  const isRunning = job?.status === 'running';

  useEffect(() => {
    if (!routineId || !isRunning) return;
    const socket = acquireSocket();
    const show = (next: GeneratorJobDto) => {
      if (next.routineId !== routineId) return;
      client.setQueryData<GeneratorJobDto | null>(generatorKey(routineId), (current) =>
        // An event of a cancelled run can arrive late.
        current?.id === next.id && current.status === 'running' ? next : current,
      );
    };
    socket.on('routine:progress', show);
    socket.on('routine:done', show);
    socket.on('routine:failed', show);
    return () => {
      socket.off('routine:progress', show);
      socket.off('routine:done', show);
      socket.off('routine:failed', show);
      releaseSocket();
    };
  }, [client, routineId, isRunning]);

  return job;
}

const REVEAL_MS = 45;

/**
 * Shows a plan class by class. The solver often places everything in a blink, which nobody could follow.
 * A class that found a better place moves there in the same way.
 */
export function useReveal(entries: BoardEntry[]) {
  const [shown, setShown] = useState<BoardEntry[]>(() => entries.filter((entry) => entry.isLocked));

  const isSame = (a: BoardEntry | undefined, b: BoardEntry) =>
    a !== undefined && a.day === b.day && a.startPeriod === b.startPeriod && a.roomId === b.roomId;
  const shownById = new Map(shown.map((entry) => [entry.id, entry]));
  const next = entries.find((entry) => !isSame(shownById.get(entry.id), entry));
  const isComplete = !next && shown.length === entries.length;

  useEffect(() => {
    if (isComplete) return;
    if (!next || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(entries);
      return;
    }
    const timer = window.setTimeout(
      () => setShown((current) => [...current.filter((entry) => entry.id !== next.id), next]),
      REVEAL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [entries, isComplete, next]);

  return { shown, isComplete };
}
