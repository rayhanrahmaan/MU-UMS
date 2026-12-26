import { useQuery } from '@tanstack/react-query';
import type { SectionDto } from '@ums/shared';
import { api } from '@/lib/api';

/** The sections of the signed-in teacher in the active semester. */
export const useOwnSections = () =>
  useQuery({ queryKey: ['sections', 'mine'], queryFn: () => api<SectionDto[]>('/sections/mine') });
