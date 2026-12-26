import { findUnplaced, type GeneratorCheckDto } from '@ums/shared';
import { conflict } from '../../utils/errors';
import { loadBoardFrame, loadEntries } from '../routine/board.service';
import { requireRoutine } from '../routine/routine.service';
import { findProblems } from './precheck';

async function loadDraft(id: string) {
  const routine = await requireRoutine(id);
  if (routine.status !== 'draft') throw conflict('The generator works on a draft only. Copy this routine to a new draft first');
  const [frame, entries] = await Promise.all([loadBoardFrame(routine.semester), loadEntries(routine._id)]);
  return { routine, frame, entries, locked: entries.filter((entry) => entry.isLocked) };
}

function describe({ frame, entries, locked }: Awaited<ReturnType<typeof loadDraft>>): GeneratorCheckDto {
  return {
    classes: findUnplaced({ sections: frame.sections, entries: locked }).length,
    locked: locked.length,
    movable: entries.length - locked.length,
    problems: findProblems(frame, locked),
  };
}

export const getCheck = async (id: string): Promise<GeneratorCheckDto> => describe(await loadDraft(id));
