import type { Plan } from './plan';
import type { Scorer } from './score';
import type { Random } from './search';

export interface ImproveOptions {
  random: Random;
  /** End of the work as a value of `Date.now()`. */
  deadline: number;
  /** Called for each plan that is better than all before. */
  onBetter: (cost: number) => void;
  /** Called often, for the time on the screen. */
  onTick: () => void;
}

/** Stops when nothing got better for this long. */
const PATIENCE_MS = 3000;
/** How bad a step may be at the start, and how fast this falls. */
const START_HEAT = 3;
const COOLING_MS = 1500;
const LOWEST_HEAT = 0.05;

/**
 * Moves and swaps classes in small random steps. In the beginning a slightly worse step is accepted too,
 * so the plan does not get stuck early. Also tries again to place classes that are still open.
 */
export function improvePlan(plan: Plan, scorer: Scorer, { random, deadline, onBetter, onTick }: ImproveOptions) {
  const { classes } = plan;
  if (classes.length === 0) return;
  const pick = (count: number) => Math.floor(random() * count);
  const startedAt = Date.now();
  let lastGain = startedAt;
  let heat = START_HEAT;
  let cost = scorer.total();
  let best = { cost, plan: plan.save() };

  const isAccepted = (change: number) => change <= 0 || random() < Math.exp(-change / heat);

  function keepBest() {
    const isBetter = plan.placed > best.plan.placed || (plan.placed === best.plan.placed && cost < best.cost - 1e-6);
    if (!isBetter) return;
    best = { cost, plan: plan.save() };
    lastGain = Date.now();
    onBetter(cost);
  }

  /** Moves one class to another time. */
  function move() {
    const index = pick(classes.length);
    const { times } = classes[index]!;
    const oldTime = plan.timeOf[index]!;
    const newTime = pick(times.length);
    if (oldTime < 0 || newTime === oldTime) return;
    const oldRoom = plan.roomOf[index]!;
    const before = scorer.around([index]);
    plan.remove(index);
    const room = plan.findRoom(index, times[newTime]!);
    if (room >= 0) {
      plan.place(index, newTime, room);
      const change = scorer.around([index]) - before;
      if (isAccepted(change)) {
        cost += change;
        return;
      }
      plan.remove(index);
    }
    plan.place(index, oldTime, oldRoom);
  }

  /** Index of the same day and period in the list of another class, or -1. */
  const sameTime = (from: number, to: number) => {
    const time = classes[from]!.times[plan.timeOf[from]!]!;
    return classes[to]!.times.findIndex(({ day, start }) => day === time.day && start === time.start);
  };

  /** Lets two classes change places. */
  function swap() {
    const first = pick(classes.length);
    const second = pick(classes.length);
    if (first === second || !plan.isPlaced(first) || !plan.isPlaced(second)) return;
    const firstNew = sameTime(second, first);
    const secondNew = sameTime(first, second);
    if (firstNew < 0 || secondNew < 0 || firstNew === plan.timeOf[first]) return;

    const pair = [first, second];
    const old = pair.map((index) => ({ index, time: plan.timeOf[index]!, room: plan.roomOf[index]! }));
    const before = scorer.around(pair);
    pair.forEach((index) => plan.remove(index));
    const firstRoom = plan.findRoom(first, classes[first]!.times[firstNew]!);
    if (firstRoom >= 0) {
      plan.place(first, firstNew, firstRoom);
      const secondRoom = plan.findRoom(second, classes[second]!.times[secondNew]!);
      if (secondRoom >= 0) {
        plan.place(second, secondNew, secondRoom);
        const change = scorer.around(pair) - before;
        if (isAccepted(change)) {
          cost += change;
          return;
        }
        plan.remove(second);
      }
      plan.remove(first);
    }
    old.forEach(({ index, time, room }) => plan.place(index, time, room));
  }

  /** The free time that costs least, or null. */
  function cheapest(index: number) {
    let found: { time: number; room: number; cost: number } | null = null;
    classes[index]!.times.forEach((time, timeIndex) => {
      const room = plan.findRoom(index, time);
      if (room < 0) return;
      plan.place(index, timeIndex, room);
      const value = scorer.around([index]);
      plan.remove(index);
      if (!found || value < found.cost) found = { time: timeIndex, room, cost: value };
    });
    return found as { time: number; room: number } | null;
  }

  /** Places an open class and moves up to two classes out of its way. */
  function insert(open: number) {
    const { times, rooms, teacher, cohort } = classes[open]!;
    if (times.length === 0 || rooms.length === 0) return;
    const timeIndex = pick(times.length);
    const time = times[timeIndex]!;
    const room = rooms[pick(rooms.length)]!;
    const inTheWay = classes.flatMap((item, index) => {
      const other = item.times[plan.timeOf[index]!];
      if (!other || other.day !== time.day) return [];
      const isBusy = item.teacher === teacher || (cohort >= 0 && item.cohort === cohort) || plan.roomOf[index] === room;
      return isBusy && (other.mask & time.mask) !== 0 ? [index] : [];
    });
    if (inTheWay.length > 2) return;

    const old = inTheWay.map((index) => ({ index, time: plan.timeOf[index]!, room: plan.roomOf[index]! }));
    const moved: number[] = [];
    inTheWay.forEach((index) => plan.remove(index));
    if (plan.isTimeFree(open, time) && plan.isRoomFree(room, time)) {
      plan.place(open, timeIndex, room);
      moved.push(open);
      for (const index of inTheWay) {
        const place = cheapest(index);
        if (!place) break;
        plan.place(index, place.time, place.room);
        moved.push(index);
      }
      if (moved.length === inTheWay.length + 1) {
        cost = scorer.total();
        return;
      }
    }
    moved.forEach((index) => plan.remove(index));
    old.forEach((item) => plan.place(item.index, item.time, item.room));
  }

  for (let step = 0; ; step += 1) {
    if (step % 64 === 0) {
      const now = Date.now();
      if (now > deadline || now - lastGain > PATIENCE_MS) break;
      heat = Math.max(LOWEST_HEAT, START_HEAT * Math.exp(-(now - startedAt) / COOLING_MS));
      onTick();
    }
    const isOpen = plan.placed < classes.length;
    if (isOpen && step % 8 === 0) {
      const open = classes.flatMap((_, index) => (plan.isPlaced(index) ? [] : [index]));
      insert(open[pick(open.length)]!);
    } else if (random() < 0.7) move();
    else swap();
    keepBest();
  }
  plan.restore(best.plan);
}
