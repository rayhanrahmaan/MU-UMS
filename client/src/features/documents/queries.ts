import { useQuery } from '@tanstack/react-query';
import type { AdmitCardDto, OwnTranscriptDto } from '@ums/shared';
import { api } from '@/lib/api';

/** Loaded again on each visit, because the office can clear the dues at any time. */
export const useAdmitCard = () =>
  useQuery({
    queryKey: ['admit-card'],
    queryFn: () => api<AdmitCardDto>('/admit-cards/mine'),
    refetchOnMount: 'always',
  });

export const useOwnTranscripts = () =>
  useQuery({ queryKey: ['transcripts', 'mine'], queryFn: () => api<OwnTranscriptDto[]>('/transcripts/mine') });
