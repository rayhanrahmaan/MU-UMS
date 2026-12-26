import type { SectionDto, SemesterDto, SetupSummaryDto } from '@ums/shared';
import { campusNow } from '@/lib/campusTime';
import { formatDay } from '@/lib/format';
import { windowOf, windowText } from '@/lib/registrationWindow';
import type { RoutineOverview } from './useAdminOverview';

export const STAGES = ['Setup', 'Routine', 'Registration', 'Classes', 'Exams', 'Results'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * Reads the stage of the semester from its records. There are no exam dates in the system,
 * so the exam stage starts after the last day and ends with the first submitted results.
 */
export function findStage(
  semester: SemesterDto,
  setup: SetupSummaryDto,
  sections: SectionDto[],
  routine: RoutineOverview,
): { stage: Stage; detail: string } {
  const today = campusNow().date;
  const { startDate, endDate, registrationOpensAt: opensAt, registrationClosesAt: closesAt } = semester;
  if (today > endDate) {
    const waiting = sections.filter((item) => item.resultStatus !== 'published').length;
    if (sections.every((item) => item.resultStatus === 'draft')) {
      return { stage: 'Exams', detail: 'No results are submitted yet.' };
    }
    return {
      stage: 'Results',
      detail: waiting > 0 ? `${waiting} sections have no published results.` : 'All results are published.',
    };
  }
  if (sections.length === 0 || [setup.cohorts, setup.courses, setup.rooms, setup.teachers].includes(0)) {
    return { stage: 'Setup', detail: 'Add courses, rooms, teachers and sections to plan the routine.' };
  }
  if (!routine.live) return { stage: 'Routine', detail: 'Publish the routine, so students see class times.' };
  if (today >= startDate) return { stage: 'Classes', detail: `Classes run until ${formatDay(endDate)}.` };
  const state = windowOf(semester);
  if (state === 'closed') return { stage: 'Classes', detail: `Classes start on ${formatDay(startDate)}.` };
  return { stage: 'Registration', detail: `${windowText({ state, opensAt, closesAt })}.` };
}
