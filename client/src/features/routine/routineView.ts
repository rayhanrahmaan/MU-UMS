import type { BoardEntry, BoardSection, Ref, RoutineBoardDto, UnplacedClass } from '@ums/shared';

export const VIEW_KINDS = ['cohort', 'teacher', 'room'] as const;
export type ViewKind = (typeof VIEW_KINDS)[number];
export const viewLabels: Record<ViewKind, string> = { cohort: 'Batch-Section', teacher: 'Teacher', room: 'Room' };

/** The part of the routine on the screen. An empty cohort ID means sections without a cohort. */
export interface RoutineView {
  kind: ViewKind;
  id: string;
}

const byLabel = (a: Ref, b: Ref) => a.label.localeCompare(b.label, 'en', { numeric: true });

export function choicesFor({ sections, rooms }: Pick<RoutineBoardDto, 'sections' | 'rooms'>, kind: ViewKind): Ref[] {
  if (kind === 'room') return rooms.map(({ id, name }) => ({ id, label: name })).sort(byLabel);
  if (kind === 'teacher') {
    const teachers = new Map(sections.map(({ teacher }) => [teacher.id, { id: teacher.id, label: teacher.name }]));
    return [...teachers.values()].sort(byLabel);
  }
  const cohorts = new Map(sections.flatMap(({ cohort }) => (cohort ? [[cohort.id, cohort] as const] : [])));
  const choices = [...cohorts.values()].sort(byLabel);
  return sections.some((section) => !section.cohort) ? [...choices, { id: '', label: 'Open to all Batch-Sections' }] : choices;
}

const isSectionInView = (section: BoardSection, { kind, id }: RoutineView) =>
  kind === 'teacher' ? section.teacher.id === id : (section.cohort?.id ?? '') === id;

export function entriesInView(board: RoutineBoardDto, view: RoutineView): BoardEntry[] {
  if (view.kind === 'room') return board.entries.filter((entry) => entry.roomId === view.id);
  const visible = new Set(board.sections.filter((item) => isSectionInView(item, view)).map((item) => item.id));
  return board.entries.filter((entry) => visible.has(entry.sectionId));
}

/** The room view lists every class that needs this type of room. */
export function isUnplacedInView(board: RoutineBoardDto, item: UnplacedClass, view: RoutineView): boolean {
  const section = board.sections.find((entry) => entry.id === item.sectionId);
  if (!section) return false;
  if (view.kind !== 'room') return isSectionInView(section, view);
  const room = board.rooms.find((entry) => entry.id === view.id);
  return section.meetings[item.meetingIndex]?.roomType === room?.type;
}
