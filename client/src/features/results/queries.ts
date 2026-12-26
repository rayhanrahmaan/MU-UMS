import { useQuery } from '@tanstack/react-query';
import type { MarksheetDto, SectionResultDto, SemesterResultDto } from '@ums/shared';
import { api } from '@/lib/api';

/** Own sections for a teacher, all sections of the active semester for an admin. */
export const useSectionResults = (isEnabled = true) =>
  useQuery({
    queryKey: ['results', 'sections'],
    queryFn: () => api<SectionResultDto[]>('/results/sections'),
    enabled: isEnabled,
  });

export const marksheetKey = (id: string) => ['results', 'marksheet', id];
export const useMarksheet = (id: string) =>
  useQuery({
    queryKey: marksheetKey(id),
    queryFn: () => api<MarksheetDto>(`/results/sections/${id}`),
    staleTime: 0,
  });

export const useOwnResults = () =>
  useQuery({ queryKey: ['results', 'mine'], queryFn: () => api<SemesterResultDto[]>('/results/mine') });
