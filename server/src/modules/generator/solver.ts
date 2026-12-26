import type { BoardEntry, GeneratorPhase, UnplacedReason } from '@ums/shared';
import { explainUnplaced } from './explain';
import { improvePlan } from './improve';
import { Plan } from './plan';
import type { GeneratorBoard } from './precheck';
import { Scorer } from './score';
import { createRandom, searchPlan } from './search';

export interface SolverInput {
  board: GeneratorBoard;
  locked: BoardEntry[];
  seed: number;
  /** End of the run as a value of `Date.now()`. */
  deadline: number;
}

export interface SolverState {
  phase: GeneratorPhase;
  placed: number;
  score: number;
  entries: BoardEntry[];
}

/** The search for a complete plan may take this share of the time. The rest belongs to the improvement. */
const SEARCH_SHARE = 0.5;
const REPORT_EVERY_MS = 150;

/** The whole run: place all classes, then make the plan better. Calls `report` a few times per second. */
export function solve(
  { board, locked, seed, deadline }: SolverInput,
  report: (state: SolverState) => void,
): SolverState & { unplaced: UnplacedReason[] } {
  const plan = new Plan(board, locked);
  const scorer = new Scorer(plan);
  const random = createRandom(seed);
  const total = plan.classes.length || 1;

  const pointsOf = (cost: number, placed: number) => Math.round((scorer.points(cost) * placed) / total);
  const stateOf = (phase: GeneratorPhase, cost: number): SolverState => ({
    phase,
    placed: plan.placed,
    score: pointsOf(cost, plan.placed),
    entries: plan.toEntries(plan.save()),
  });

  // The screen shows the best plan so far. It is copied only when it is sent.
  let best = stateOf('placing', scorer.total());
  let isSent = true;
  let lastReport = 0;
  const send = () => {
    const now = Date.now();
    if (isSent || now - lastReport < REPORT_EVERY_MS) return;
    lastReport = now;
    isSent = true;
    report(best);
  };

  const now = Date.now();
  searchPlan(plan, {
    random,
    deadline: now + (deadline - now) * SEARCH_SHARE,
    rank: (index, timeIndex) => {
      const room = plan.findRoom(index, plan.classes[index]!.times[timeIndex]!);
      plan.place(index, timeIndex, room);
      const cost = scorer.around([index]);
      plan.remove(index);
      return cost;
    },
    onProgress: () => {
      if (plan.placed <= best.placed) return;
      best = stateOf('placing', scorer.total());
      isSent = false;
      send();
    },
  });

  best = stateOf('improving', scorer.total());
  lastReport = 0;
  isSent = false;
  send();
  improvePlan(plan, scorer, {
    random,
    deadline,
    onBetter: (cost) => {
      best = stateOf('improving', cost);
      isSent = false;
    },
    onTick: send,
  });

  const result = stateOf('improving', scorer.total());
  return { ...result, unplaced: explainUnplaced(board, result.entries) };
}
