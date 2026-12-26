import { randomInt, randomUUID } from 'node:crypto';
import type { Worker } from 'node:worker_threads';
import type { Types } from 'mongoose';
import {
  findUnplaced,
  GENERATOR_LIMIT_SECONDS,
  slotKeysFor,
  type GeneratorCheckDto,
  type GeneratorJobDto,
  type RoutineBoardDto,
  type UnplacedReason,
} from '@ums/shared';
import { logger } from '../../config/logger';
import { getIo, userRoom } from '../../sockets/io';
import { AppError, conflict, notFound } from '../../utils/errors';
import { findAllClashes, loadBoardFrame, loadEntries } from '../routine/board.service';
import { editDraft, requireRoutine } from '../routine/routine.service';
import { RoutineEntryModel } from '../routine/routineEntry.model';
import { findProblems } from './precheck';
import type { SolverState } from './solver';
import { startWorker } from './startWorker';

const LIMIT_MS = GENERATOR_LIMIT_SECONDS * 1000;
/** The solver ends a little earlier, so its answer arrives inside the limit. */
const RESERVE_MS = 500;
/** A thread that does not answer is stopped after this extra time. */
const GRACE_MS = 3000;
/** A result that nobody accepts is forgotten. */
const KEEP_RESULT_MS = 30 * 60_000;

interface Job {
  dto: GeneratorJobDto;
  owner: Types.ObjectId;
  /** Revision of the draft at the start. A draft that changed since then does not take the result. */
  revision: number;
  startedAt: number;
  worker: Worker | null;
  timer: NodeJS.Timeout | null;
}

/** Runs and results live in memory, one per draft. The database changes only when a result is accepted. */
const jobs = new Map<string, Job>();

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

const elapsedOf = (job: Job) => Math.min(LIMIT_MS, Date.now() - job.startedAt);

/** The run or the result of a draft, for a page that was loaded again. */
export function getJob(id: string): GeneratorJobDto | null {
  const job = jobs.get(id);
  if (!job) return null;
  return job.dto.status === 'running' ? { ...job.dto, elapsedMs: elapsedOf(job) } : job.dto;
}

function stopWorker(job: Job) {
  if (job.timer) clearTimeout(job.timer);
  job.timer = null;
  const { worker } = job;
  job.worker = null;
  worker?.removeAllListeners();
  // A late error of a stopped thread must not end the server.
  worker?.on('error', () => undefined);
  void worker?.terminate();
}

function finish(job: Job, change: Partial<GeneratorJobDto>) {
  stopWorker(job);
  Object.assign(job.dto, change, { elapsedMs: elapsedOf(job) });
  job.timer = setTimeout(() => {
    if (jobs.get(job.dto.routineId) === job) jobs.delete(job.dto.routineId);
  }, KEEP_RESULT_MS);
  job.timer.unref();
  const event = job.dto.status === 'done' ? 'routine:done' : 'routine:failed';
  getIo()?.to(userRoom(job.owner.toString())).emit(event, job.dto);
}

type WorkerMessage =
  | { type: 'progress'; state: SolverState }
  | { type: 'done'; state: SolverState & { unplaced: UnplacedReason[] } };

/** Starts a run in a worker thread. `acceptProblems` means that the admin has read why some classes cannot fit. */
export async function startJob(owner: Types.ObjectId, id: string, acceptProblems: boolean): Promise<GeneratorJobDto> {
  const draft = await loadDraft(id);
  const { classes, problems } = describe(draft);
  const blocking = problems.find((problem) => problem.isBlocking);
  if (blocking) throw conflict(blocking.message);
  if (problems.length > 0 && !acceptProblems) {
    throw new AppError(409, 'IMPOSSIBLE_CLASSES', 'Some classes cannot get a place', problems);
  }
  // One run uses a whole processor core, so the server does one at a time.
  const running = [...jobs.values()].find((job) => job.dto.status === 'running');
  if (running) {
    throw conflict(
      running.dto.routineId === id
        ? 'The generator already works on this draft'
        : 'The generator works on another draft now. Try again in a few seconds',
    );
  }
  const previous = jobs.get(id);
  if (previous) stopWorker(previous);

  const { week, sections, rooms } = draft.frame;
  const startedAt = Date.now();
  const job: Job = {
    dto: {
      id: randomUUID(),
      routineId: id,
      status: 'running',
      phase: 'placing',
      placed: 0,
      total: classes,
      score: 0,
      elapsedMs: 0,
      entries: draft.locked,
      unplaced: [],
      message: null,
    },
    owner,
    revision: draft.routine.revision,
    startedAt,
    worker: null,
    timer: null,
  };
  jobs.set(id, job);
  const fail = (error: unknown) => {
    // The run can be cancelled or finished by now.
    if (jobs.get(id) !== job || job.dto.status !== 'running') return;
    if (error) logger.error({ err: error }, 'The routine generator failed');
    finish(job, { status: 'failed', message: 'The generator stopped because of a problem. Your draft did not change.' });
  };

  let worker: Worker;
  try {
    worker = await startWorker({
      board: { week, sections, rooms },
      locked: draft.locked,
      seed: randomInt(2 ** 32),
      deadline: startedAt + LIMIT_MS - RESERVE_MS,
    });
  } catch (error) {
    fail(error);
    return job.dto;
  }
  // Cancelled while the thread was starting.
  if (jobs.get(id) !== job) {
    void worker.terminate();
    return job.dto;
  }
  job.worker = worker;
  job.timer = setTimeout(() => fail(new Error('The solver did not answer in time')), LIMIT_MS + GRACE_MS);
  worker.on('message', ({ type, state }: WorkerMessage) => {
    if (type === 'done') {
      finish(job, { ...state, status: 'done' });
      return;
    }
    Object.assign(job.dto, state, { elapsedMs: elapsedOf(job) });
    getIo()?.to(userRoom(owner.toString())).emit('routine:progress', job.dto);
  });
  worker.on('error', fail);
  worker.on('exit', (code) => fail(new Error(`The solver ended with code ${code}`)));
  return job.dto;
}

/** Stops a run, or drops a result. The draft stays as it was. */
export function dropJob(id: string) {
  const job = jobs.get(id);
  if (!job) return;
  jobs.delete(id);
  stopWorker(job);
}

/** Writes the result into the draft. Locked classes stay untouched and everything is checked once more. */
export async function acceptJob(id: string): Promise<RoutineBoardDto> {
  const job = jobs.get(id);
  if (!job || job.dto.status !== 'done') throw notFound('A finished plan for this draft');
  const planned = job.dto.entries.filter((entry) => !entry.isLocked);
  const saved = await editDraft(id, async ({ board, routine, session }) => {
    // `editDraft` has raised the revision by one.
    if (routine.revision !== job.revision + 1) {
      throw conflict('The draft changed after the generator started. Go back to the draft and run it again');
    }
    const locked = board.entries.filter((entry) => entry.isLocked);
    const [clash] = findAllClashes({ ...board, entries: [...locked, ...planned] });
    if (clash) throw conflict(`${clash.message}. Teachers, rooms or sections changed meanwhile, so run the generator again`);

    await RoutineEntryModel.deleteMany({ routine: routine._id, isLocked: false }, { session });
    const sectionById = new Map(board.sections.map((section) => [section.id, section]));
    await RoutineEntryModel.insertMany(
      planned.map(({ sectionId, meetingIndex, roomId, day, startPeriod, length }) => {
        const { teacher, cohort } = sectionById.get(sectionId)!;
        return {
          routine: routine._id,
          section: sectionId,
          meetingIndex,
          teacher: teacher.id,
          cohort: cohort?.id ?? null,
          room: roomId,
          day,
          startPeriod,
          length,
          slotKeys: slotKeysFor(day, startPeriod, length),
        };
      }),
      { session },
    );
  });
  dropJob(id);
  return saved;
}
