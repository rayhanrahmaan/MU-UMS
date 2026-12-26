import type { Plan } from './plan';

export type Random = () => number;

/** Small and fast random numbers. The same seed always gives the same plan. */
export function createRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export interface SearchOptions {
  random: Random;
  /** End of the search as a value of `Date.now()`. */
  deadline: number;
  /** Lower is better. Decides which free time is tried first. */
  rank: (index: number, timeIndex: number) => number;
  /** Called when the plan holds more classes than in this attempt before. */
  onProgress: () => void;
}

/** Steps of the first attempt. Later attempts get more, so a hard plan is searched more deeply. */
const FIRST_STEPS = 2000;
const MAX_STEPS = 200_000;

/** Free times of a class, the best one first. A little chance makes every attempt different. */
function optionsOf(plan: Plan, index: number, { random, rank }: SearchOptions) {
  return plan.classes[index]!.times
    .flatMap((time, timeIndex) => {
      const room = plan.findRoom(index, time);
      return room < 0 ? [] : [{ timeIndex, room, value: rank(index, timeIndex) + random() }];
    })
    .sort((a, b) => a.value - b.value);
}

function countOptions(plan: Plan, index: number): number {
  let count = 0;
  for (const time of plan.classes[index]!.times) if (plan.findRoom(index, time) >= 0) count += 1;
  return count;
}

/**
 * The open class with the fewest free times. `failures` counts how often a class had no place left,
 * so classes that cause trouble come earlier in the next attempt.
 */
function chooseClass(plan: Plan, candidates: number[], failures: number[], random: Random, skipBlocked: boolean) {
  let chosen = -1;
  let lowest = Infinity;
  for (const index of candidates) {
    if (plan.isPlaced(index)) continue;
    const count = countOptions(plan, index);
    if (count === 0) {
      if (skipBlocked) continue;
      return index;
    }
    const value = count / (1 + failures[index]!) + random() * 0.5;
    if (value < lowest) {
      lowest = value;
      chosen = index;
    }
  }
  return chosen;
}

type Outcome = 'complete' | 'impossible' | 'stopped';

/** One attempt with backtracking. After `stopped` the plan keeps the classes that were placed. */
function attempt(plan: Plan, candidates: number[], failures: number[], maxSteps: number, options: SearchOptions): Outcome {
  let steps = 0;
  let isStopped = false;
  let most = 0;

  const placeNext = (): boolean => {
    if (plan.placed === candidates.length) return true;
    const index = chooseClass(plan, candidates, failures, options.random, false);
    const choices = optionsOf(plan, index, options);
    if (choices.length === 0) {
      failures[index]! += 1;
      return false;
    }
    for (const { timeIndex, room } of choices) {
      steps += 1;
      if (steps > maxSteps || Date.now() > options.deadline) {
        isStopped = true;
        return false;
      }
      plan.place(index, timeIndex, room);
      if (plan.placed > most) {
        most = plan.placed;
        options.onProgress();
      }
      if (placeNext()) return true;
      if (isStopped) return false;
      plan.remove(index);
    }
    return false;
  };

  if (placeNext()) return 'complete';
  return isStopped ? 'stopped' : 'impossible';
}

/** Places every class that still has a free time, without backtracking. */
function fillUp(plan: Plan, candidates: number[], failures: number[], options: SearchOptions) {
  for (;;) {
    const index = chooseClass(plan, candidates, failures, options.random, true);
    if (index < 0) return;
    const [best] = optionsOf(plan, index, options);
    plan.place(index, best!.timeIndex, best!.room);
    options.onProgress();
  }
}

/**
 * Places the class with the fewest options first and goes back when it is stuck. When an attempt takes
 * too long it starts again in a new random order. Leaves the plan with the most classes in place.
 */
export function searchPlan(plan: Plan, options: SearchOptions): Outcome {
  // A class without any room or time would stop every attempt, so it stays out of the search.
  const candidates = plan.classes.flatMap(({ times, rooms }, index) => (times.length > 0 && rooms.length > 0 ? [index] : []));
  const failures = plan.classes.map(() => 0);
  let best = plan.save();
  let maxSteps = FIRST_STEPS;
  for (;;) {
    plan.clear();
    const outcome = attempt(plan, candidates, failures, maxSteps, options);
    if (outcome === 'complete') return outcome;
    fillUp(plan, candidates, failures, options);
    if (plan.placed > best.placed) best = plan.save();
    if (outcome === 'impossible' || Date.now() > options.deadline) {
      plan.restore(best);
      return outcome;
    }
    maxSteps = Math.min(MAX_STEPS, Math.round(maxSteps * 1.4));
  }
}
