import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  emptyCounts,
  type AttendanceSessionDetailDto,
  type AttendanceStatus,
  type ClosedEvent,
  type MarkedEvent,
  type QrEvent,
  type RosterEntry,
} from '@ums/shared';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { acquireSocket, releaseSocket } from '@/lib/socket';

export interface LiveCode {
  url: string;
  /** Time on this device when the next code should arrive. */
  deadline: number;
}

const isNewer = (change: RosterEntry, entry: RosterEntry) => (change.markedAt ?? '') >= (entry.markedAt ?? '');

/**
 * One class with its live changes. The page can reload or lose the connection at any time:
 * after each connection it loads the full list again and joins the live events of the class.
 */
export function useLiveSession(id: string) {
  const client = useQueryClient();
  const showToast = useToast();
  const [changes, setChanges] = useState<Record<string, RosterEntry>>({});
  const [code, setCode] = useState<LiveCode | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['attendance', 'session', id],
    queryFn: () => api<AttendanceSessionDetailDto>(`/attendance/sessions/${id}`),
    staleTime: 0,
  });
  const isOpen = query.data?.status === 'open';
  const { refetch } = query;

  const applyEntry = useCallback(
    (entry: RosterEntry) => setChanges((current) => ({ ...current, [entry.student]: entry })),
    [],
  );
  /** Lists and dashboards show numbers of this class too. */
  const refreshOthers = useCallback(
    () =>
      client.invalidateQueries({
        queryKey: ['attendance'],
        predicate: ({ queryKey }) => queryKey[1] !== 'session',
      }),
    [client],
  );

  useEffect(() => {
    if (!isOpen) return;
    const socket = acquireSocket();

    const watch = () =>
      socket.emit('attendance:watch', id, (reply) => {
        if (!reply.ok) {
          setLiveError(reply.message);
          return;
        }
        setLiveError(null);
        setIsConnected(true);
        void refetch();
      });
    const handleLost = () => setIsConnected(false);
    const handleQr = ({ sessionId, url, expiresInMs }: QrEvent) => {
      if (sessionId === id) setCode({ url, deadline: Date.now() + expiresInMs });
    };
    const handleMarked = ({ sessionId, entry }: MarkedEvent) => {
      if (sessionId === id) applyEntry(entry);
    };
    const handleClosed = ({ sessionId }: ClosedEvent) => {
      if (sessionId !== id) return;
      void refetch();
      void refreshOthers();
    };

    socket.on('connect', watch);
    socket.on('disconnect', handleLost);
    socket.on('attendance:qr', handleQr);
    socket.on('attendance:marked', handleMarked);
    socket.on('attendance:closed', handleClosed);
    if (socket.connected) watch();
    return () => {
      socket.off('connect', watch);
      socket.off('disconnect', handleLost);
      socket.off('attendance:qr', handleQr);
      socket.off('attendance:marked', handleMarked);
      socket.off('attendance:closed', handleClosed);
      if (socket.connected) socket.emit('attendance:unwatch', id);
      releaseSocket();
      setCode(null);
      setIsConnected(false);
    };
  }, [id, isOpen, refetch, applyEntry, refreshOthers]);

  // A change can arrive while the full list is still loading, so the newer one of the two wins.
  const session = useMemo(() => {
    if (!query.data) return null;
    const roster = query.data.roster.map((entry) => {
      const change = changes[entry.student];
      return change && isNewer(change, entry) ? change : entry;
    });
    const counts = emptyCounts();
    for (const { status } of roster) if (status) counts[status] += 1;
    return { ...query.data, roster, counts };
  }, [query.data, changes]);

  async function mark(entry: RosterEntry, status: AttendanceStatus) {
    // Shown at once. The answer of the server replaces it.
    applyEntry({ ...entry, status, method: 'manual', markedAt: new Date().toISOString() });
    try {
      applyEntry(
        await api<RosterEntry>(`/attendance/sessions/${id}/records/${entry.student}`, {
          method: 'PUT',
          body: { status },
        }),
      );
      void refreshOthers();
    } catch (error) {
      setChanges(({ [entry.student]: _failed, ...others }) => others);
      void refetch();
      showToast(messageOf(error), 'error');
    }
  }

  async function close() {
    const closed = await api<AttendanceSessionDetailDto>(`/attendance/sessions/${id}/close`, { method: 'POST' });
    client.setQueryData(['attendance', 'session', id], closed);
    void refreshOthers();
  }

  return { query, session, code, isConnected, liveError, mark, close };
}
