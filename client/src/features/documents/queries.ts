import { useQuery } from '@tanstack/react-query';
import type { OwnTranscriptDto } from '@ums/shared';
import { api } from '@/lib/api';

export const useOwnTranscripts = () =>
  useQuery({ queryKey: ['transcripts', 'mine'], queryFn: () => api<OwnTranscriptDto[]>('/transcripts/mine') });
