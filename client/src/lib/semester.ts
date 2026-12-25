import { useQuery } from '@tanstack/react-query';
import type { Ref, SemesterDto } from '@ums/shared';
import { api } from './api';

export const useActiveSemester = () =>
  useQuery({
    queryKey: ['semester', 'active'],
    queryFn: () => api<SemesterDto | null>('/academics/semesters/active'),
  });

/** Semesters that are not archived, newest first. For admins only. */
export const useSemesterOptions = () =>
  useQuery({
    queryKey: ['options', '/academics/semesters/options'],
    queryFn: () => api<Ref[]>('/academics/semesters/options'),
  });
