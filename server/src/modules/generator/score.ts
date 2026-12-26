import type { Plan } from './plan';

const DAYS = 7;

/** How much each fault counts. A gap of a cohort is the worst one for students. */
const WEIGHTS = { cohortGap: 3, teacherGap: 1, sameDay: 4, balance: 1 };

function countBits(mask: number): number {
  let count = 0;
  for (let rest = mask; rest > 0; rest &= rest - 1) count += 1;
  return count;
}

/** Free periods between the first and the last class of a day. */
function countGaps(mask: number): number {
  if (mask === 0) return 0;
  const first = 31 - Math.clz32(mask & -mask);
  const last = 31 - Math.clz32(mask);
  return last - first + 1 - countBits(mask);
}

/** Measures a plan: gaps of cohorts and teachers, uneven days, and one course twice on a day. 0 is perfect. */
export class Scorer {
  private readonly gaps: Uint8Array;
  private readonly loads: Uint8Array;
  /** The even share of each cohort per day. */
  private readonly targets: number[];
  private readonly periods: number;

  constructor(private readonly plan: Plan) {
    const size = 1 << plan.periodCount;
    this.gaps = Uint8Array.from({ length: size }, (_, mask) => countGaps(mask));
    this.loads = Uint8Array.from({ length: size }, (_, mask) => countBits(mask));
    const totals = new Array<number>(plan.cohortCount).fill(0);
    plan.cohortBusy.forEach((mask, index) => (totals[Math.floor(index / DAYS)]! += this.loads[mask]!));
    for (const { cohort, length } of plan.classes) if (cohort >= 0) totals[cohort]! += length;
    this.targets = totals.map((total) => total / plan.days.length);
    this.periods = plan.classes.reduce((sum, item) => sum + item.length, 0) || 1;
  }

  private cohortCost(cohort: number): number {
    if (cohort < 0) return 0;
    let cost = 0;
    for (const day of this.plan.days) {
      const mask = this.plan.cohortBusy[cohort * DAYS + day]!;
      // Half a period more or less is no fault, because classes cannot be split.
      const uneven = Math.max(0, Math.abs(this.loads[mask]! - this.targets[cohort]!) - 0.5);
      cost += WEIGHTS.cohortGap * this.gaps[mask]! + WEIGHTS.balance * uneven * uneven;
    }
    return cost;
  }

  private teacherCost(teacher: number): number {
    let cost = 0;
    for (const day of this.plan.days) cost += WEIGHTS.teacherGap * this.gaps[this.plan.teacherBusy[teacher * DAYS + day]!]!;
    return cost;
  }

  private groupCost(group: number): number {
    let cost = 0;
    for (const day of this.plan.days) cost += WEIGHTS.sameDay * Math.max(0, this.plan.groupDays[group * DAYS + day]! - 1);
    return cost;
  }

  /** The part of the cost that can change when these classes move. Each teacher and cohort counts once. */
  around(indexes: number[]): number {
    const items = indexes.map((index) => this.plan.classes[index]!);
    let cost = 0;
    items.forEach((item, position) => {
      const isNew = (key: 'cohort' | 'teacher' | 'group') =>
        !items.slice(0, position).some((other) => other[key] === item[key]);
      if (isNew('cohort')) cost += this.cohortCost(item.cohort);
      if (isNew('teacher')) cost += this.teacherCost(item.teacher);
      if (isNew('group')) cost += this.groupCost(item.group);
    });
    return cost;
  }

  total(): number {
    const { cohortCount, teacherCount, groupCount } = this.plan;
    let cost = 0;
    for (let index = 0; index < cohortCount; index += 1) cost += this.cohortCost(index);
    for (let index = 0; index < teacherCount; index += 1) cost += this.teacherCost(index);
    for (let index = 0; index < groupCount; index += 1) cost += this.groupCost(index);
    return cost;
  }

  /** Turns a cost into 0 to 100 points for the screen. */
  points(cost: number): number {
    return Math.round((100 * this.periods) / (this.periods + Math.max(0, cost)));
  }
}
