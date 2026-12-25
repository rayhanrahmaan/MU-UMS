import type { BoardEntry, BoardSection, Ref, RoutineBoardDto } from '@ums/shared';

/** The part of the routine on the screen. An empty cohort ID means sections without a cohort. */
export interface RoutineView {
  kind: 'cohort';
  id: string;
}

export function cohortChoices(sections: BoardSection[]): Ref[] {
  const cohorts = new Map(sections.flatMap(({ cohort }) => (cohort ? [[cohort.id, cohort] as const] : [])));
  const choices = [...cohorts.values()].sort((a, b) => a.label.localeCompare(b.label));
  return sections.some((section) => !section.cohort) ? [...choices, { id: '', label: 'Open to all cohorts' }] : choices;
}

export const isSectionInView = (section: BoardSection, view: RoutineView) => (section.cohort?.id ?? '') === view.id;

export function entriesInView(board: RoutineBoardDto, view: RoutineView): BoardEntry[] {
  const visible = new Set(board.sections.filter((item) => isSectionInView(item, view)).map((item) => item.id));
  return board.entries.filter((entry) => visible.has(entry.sectionId));
}
