import type { BoardEntry } from './routine';

/** The generator always stops after this time and shows the best plan so far. */
export const GENERATOR_LIMIT_SECONDS = 20;

export interface GeneratorProblem {
  message: string;
  /** The generator cannot start. Other problems only leave some classes without a place. */
  isBlocking: boolean;
}

/** What the generator would do, and what makes a complete routine impossible. */
export interface GeneratorCheckDto {
  /** Classes that get a place. Locked classes are not part of this number. */
  classes: number;
  locked: number;
  /** Classes that have a place now and can move. */
  movable: number;
  problems: GeneratorProblem[];
}

export type GeneratorPhase = 'placing' | 'improving';

/** A class that found no place, with the reason in simple words. */
export interface UnplacedReason {
  name: string;
  courseTitle: string;
  reason: string;
}

/** One run of the generator. The draft itself changes only when the result is accepted. */
export interface GeneratorJobDto {
  id: string;
  routineId: string;
  status: 'running' | 'done' | 'failed';
  phase: GeneratorPhase;
  /** Classes with a place, without the locked ones. */
  placed: number;
  total: number;
  /** Quality of the best plan, from 0 to 100. Few gaps and balanced days give more points. */
  score: number;
  elapsedMs: number;
  /** The best plan so far. Contains the locked classes too. */
  entries: BoardEntry[];
  /** Filled when the run is done. */
  unplaced: UnplacedReason[];
  /** Set when the run failed. */
  message: string | null;
}
