import { useQuery } from '@tanstack/react-query';
import type { PersonalRoutineDto } from '@ums/shared';
import { api } from '@/lib/api';

export const usePersonalRoutine = () =>
  useQuery({
    queryKey: ['routine', 'mine'],
    queryFn: () => api<PersonalRoutineDto>('/routines/mine'),
  });
