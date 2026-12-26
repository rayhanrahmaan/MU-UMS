import type { Types } from 'mongoose';
import {
  describeTime,
  examsOverlap,
  slotKeysFor,
  type ExamTime,
  type RegistrationBlock,
  type WeeklyClass,
  type WeekShape,
  type WindowState,
} from '@ums/shared';

export interface OfferedSection {
  _id: Types.ObjectId;
  label: string;
  capacity: number;
  enrolledCount: number;
  course: {
    _id: Types.ObjectId;
    code: string;
    title: string;
    credits: number;
    prerequisites: { _id: Types.ObjectId; code: string }[];
  };
  teacher: { name: string };
  cohort: { _id: Types.ObjectId; label: string } | null;
}

export interface RuleContext {
  window: WindowState;
  week: WeekShape;
  maxCredits: number;
  sectionById: Map<string, OfferedSection>;
  /** Weekly classes by section ID. Empty while no routine is live. */
  classesBySection: Map<string, WeeklyClass[]>;
  /** Exam times by section ID, for the sections that have an exam. */
  examsBySection: Map<string, ExamTime>;
  /** Section IDs that the student has in this semester. */
  registered: string[];
  /** Course IDs that the student passed, from published results only. */
  passed: Set<string>;
}

const windowMessages: Record<Exclude<WindowState, 'open'>, string> = {
  unset: 'Registration is not open yet',
  upcoming: 'Registration has not started yet',
  closed: 'Registration is closed',
};

export function usedCredits({ registered, sectionById }: Pick<RuleContext, 'registered' | 'sectionById'>): number {
  return registered.reduce((sum, id) => sum + (sectionById.get(id)?.course.credits ?? 0), 0);
}

export function findWindowBlock(window: WindowState): RegistrationBlock | null {
  return window === 'open' ? null : { code: 'WINDOW_CLOSED', message: windowMessages[window] };
}

function findClash(section: OfferedSection, context: RuleContext): string | null {
  const { classesBySection, registered, sectionById, week } = context;
  for (const item of classesBySection.get(section._id.toString()) ?? []) {
    const keys = slotKeysFor(item.day, item.startPeriod, item.length);
    for (const otherId of registered) {
      const other = classesBySection
        .get(otherId)
        ?.find((entry) => slotKeysFor(entry.day, entry.startPeriod, entry.length).some((key) => keys.includes(key)));
      if (other) {
        const owner = sectionById.get(otherId);
        const name = owner ? `${owner.course.code} ${owner.label}` : other.name;
        return `Clashes with ${name} on ${describeTime(week, item.day, item.startPeriod, item.length)}`;
      }
    }
  }
  return null;
}

const examDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function findExamClash(section: OfferedSection, { examsBySection, registered, sectionById }: RuleContext): string | null {
  const exam = examsBySection.get(section._id.toString());
  if (!exam) return null;
  for (const otherId of registered) {
    const other = examsBySection.get(otherId);
    if (!other || !examsOverlap(exam, other)) continue;
    const owner = sectionById.get(otherId);
    const name = owner ? `${owner.course.code} ${owner.label}` : 'another course';
    return `Exam at the same time as ${name}, on ${examDay.format(new Date(other.date))} from ${other.start} to ${other.end}`;
  }
  return null;
}

/**
 * The first reason that stops a registration, or null when the section is available.
 * The page and the registration itself both use this function, so they always agree.
 */
export function findBlock(section: OfferedSection, context: RuleContext): RegistrationBlock | null {
  const windowBlock = findWindowBlock(context.window);
  if (windowBlock) return windowBlock;

  const { course } = section;
  const taken = context.registered
    .map((id) => context.sectionById.get(id))
    .find((item) => item?.course._id.equals(course._id));
  if (taken) {
    return {
      code: 'ALREADY_REGISTERED',
      message: `You already have section ${taken.label}. Drop it first to change section`,
    };
  }

  const missing = course.prerequisites.filter((item) => !context.passed.has(item._id.toString()));
  if (missing.length > 0) {
    return {
      code: 'PREREQUISITE_MISSING',
      message: `You need to pass ${missing.map((item) => item.code).join(' and ')} first`,
    };
  }
  if (section.enrolledCount >= section.capacity) {
    return { code: 'SECTION_FULL', message: `This section is full. All ${section.capacity} seats are taken` };
  }
  const clash = findClash(section, context);
  if (clash) return { code: 'TIME_CLASH', message: clash };
  const examClash = findExamClash(section, context);
  if (examClash) return { code: 'EXAM_CLASH', message: examClash };

  const total = usedCredits(context) + course.credits;
  if (total > context.maxCredits) {
    return {
      code: 'CREDIT_LIMIT',
      message: `This would bring you to ${total} credits. The limit is ${context.maxCredits}`,
    };
  }
  return null;
}
