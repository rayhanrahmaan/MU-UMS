import { useQuery } from '@tanstack/react-query';
import {
  findUnplaced,
  type Page,
  type RoutineBoardDto,
  type RoutineDto,
  type SectionDto,
  type SetupSummaryDto,
} from '@ums/shared';
import { api } from '@/lib/api';

export const useSetupSummary = () =>
  useQuery({
    queryKey: ['academics', 'summary'],
    queryFn: () => api<SetupSummaryDto>('/academics/summary'),
    staleTime: 0,
  });

/** Every section in use of the semester. The API sends at most 100 at a time. */
export const useSemesterSections = (semester: string | undefined) =>
  useQuery({
    queryKey: ['sections', semester, 'overview'],
    queryFn: async () => {
      const load = (page: number) =>
        api<Page<SectionDto>>('/sections', { query: { semester: semester!, archived: false, page, pageSize: 100 } });
      const first = await load(1);
      const others = Array.from({ length: Math.ceil(first.total / 100) - 1 }, (_, index) => load(index + 2));
      return [first, ...(await Promise.all(others))].flatMap((page) => page.items);
    },
    enabled: Boolean(semester),
    staleTime: 0,
  });

export interface RoutineOverview {
  live: RoutineDto | null;
  draft: RoutineDto | null;
  /** Classes of the draft, or of the live routine when there is no draft. */
  placed: number;
  unplaced: number;
}

export const useRoutineOverview = (semester: string | undefined) =>
  useQuery({
    // Not the key of the editor, which must always start from its own fresh copy.
    queryKey: ['routine', 'overview', semester],
    queryFn: async (): Promise<RoutineOverview> => {
      const routines = await api<RoutineDto[]>('/routines', { query: { semester: semester! } });
      const live = routines.find((item) => item.status === 'published') ?? null;
      const draft = routines.find((item) => item.status === 'draft') ?? null;
      const shown = draft ?? live;
      if (!shown) return { live, draft, placed: 0, unplaced: 0 };
      const board = await api<RoutineBoardDto>(`/routines/${shown.id}`);
      return { live, draft, placed: board.entries.length, unplaced: findUnplaced(board).length };
    },
    enabled: Boolean(semester),
    staleTime: 0,
  });
