import { useEffect } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EventDto, NoticeEvent, NoticeInboxDto } from '@ums/shared';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { acquireSocket, releaseSocket } from '@/lib/socket';

/** The newest notices of the signed-in user, with the number of unread ones. */
export const useInbox = (page = 1, pageSize = 6) =>
  useQuery({
    queryKey: ['notices', 'inbox', { page, pageSize }],
    queryFn: () => api<NoticeInboxDto>('/notices', { query: { page, pageSize } }),
    placeholderData: keepPreviousData,
  });

export const useUpcomingEvents = () =>
  useQuery({ queryKey: ['events', 'upcoming'], queryFn: () => api<EventDto[]>('/events/upcoming') });

/** Marks one notice as read, or all of them without an ID. */
export function useMarkRead() {
  const client = useQueryClient();
  const showToast = useToast();
  return useMutation({
    mutationFn: (id: string | null) => api(id ? `/notices/${id}/read` : '/notices/read-all', { method: 'POST' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['notices'] }),
    onError: (error) => showToast(messageOf(error), 'error'),
  });
}

/** Shows new notices while the app is open. After a lost connection it loads what was missed. */
export function useNoticeFeed() {
  const client = useQueryClient();
  const showToast = useToast();
  useEffect(() => {
    const socket = acquireSocket();
    const refresh = () => void client.invalidateQueries({ queryKey: ['notices'] });
    const announce = ({ title }: NoticeEvent) => {
      refresh();
      showToast(`New notice: ${title}`);
    };
    socket.on('connect', refresh);
    socket.on('notice:new', announce);
    return () => {
      socket.off('connect', refresh);
      socket.off('notice:new', announce);
      releaseSocket();
    };
  }, [client, showToast]);
}
