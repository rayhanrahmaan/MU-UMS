import type { Types } from 'mongoose';
import {
  createClashChecker,
  DEFAULT_MARK_DISTRIBUTION,
  gradeForTotal,
  parseStudentId,
  slotKeysFor,
  university,
  type BoardEntry,
} from '@ums/shared';
import { inTransaction } from '../config/db';
import { CohortModel, CourseModel, RoomModel } from '../modules/academics/academics.models';
import { EnrollmentModel } from '../modules/registration/enrollment.model';
import { loadBoardFrame } from '../modules/routine/board.service';
import { RoutineModel } from '../modules/routine/routine.model';
import { RoutineEntryModel } from '../modules/routine/routineEntry.model';
import { SectionModel } from '../modules/sections/section.model';
import { StudentModel } from '../modules/users/student.model';
import { TeacherModel } from '../modules/users/teacher.model';
import * as data from './data';

type Ids = Map<string, Types.ObjectId>;

const COHORTS = ['CSE-59-A', 'CSE-59-B'];

function idFrom(ids: Ids, key: string): Types.ObjectId {
  const id = ids.get(key);
  if (!id) throw new Error(`The seed data refers to "${key}", which does not exist`);
  return id;
}

/** A steady result between 55 and 89 for each student and course, so every run gives the same one. */
export const demoTotal = (studentIndex: number, courseIndex: number) => 55 + ((studentIndex * 7 + courseIndex * 11) % 35);

/** Splits a total over the parts. The last part takes what rounding leaves. */
export function splitMarks(total: number) {
  let left = total;
  return DEFAULT_MARK_DISTRIBUTION.map(({ name, max }, index) => {
    const isLast = index === DEFAULT_MARK_DISTRIBUTION.length - 1;
    const score = isLast ? left : Math.round((total * max) / 100);
    left -= score;
    return { name, score };
  });
}

interface NewEnrollment {
  student: Types.ObjectId;
  section: Types.ObjectId;
  course: Types.ObjectId;
  semester: Types.ObjectId;
  credits: number;
  total?: number;
}

/** Adds registrations that do not exist yet. A course that a student dropped stays dropped. */
async function ensureEnrollments(items: NewEnrollment[]) {
  if (items.length === 0) return;
  await EnrollmentModel.bulkWrite(
    items.map(({ student, course, semester, section, credits, total }) => {
      const band = total === undefined ? null : gradeForTotal(total);
      return {
        updateOne: {
          filter: { student, course, semester },
          update: {
            $setOnInsert: {
              section,
              credits,
              status: 'enrolled' as const,
              marks: total === undefined ? [] : splitMarks(total),
              total: total ?? null,
              grade: band?.grade ?? null,
              gradePoint: band?.point ?? null,
            },
          },
          upsert: true,
        },
      };
    }),
  );
}

/** Sets the seat count of the demo sections to the number of registrations that exist. */
async function recountSeats(sections: Types.ObjectId[]) {
  for (const section of sections) {
    await inTransaction(async (session) => {
      const count = await EnrollmentModel.countDocuments({ section, status: 'enrolled' }).session(session);
      await SectionModel.updateOne({ _id: section }, { enrolledCount: count }, { session });
    });
  }
}

interface SeedContext {
  courseIds: Ids;
  semesterIds: Ids;
  /** IDs of the demo students by cohort label. */
  studentIds: Map<string, string[]>;
}

/** Two sections meet at the same time when the demo plan gives them the same slot. */
function meetsAtSameTime(first: string, second: string) {
  const slotsOf = (name: string) =>
    data.activeSections.find((item) => `${item.course} ${item.label}` === name)?.slots.map(String) ?? [];
  const slots = slotsOf(second);
  return slotsOf(first).some((slot) => slots.includes(slot));
}

/** Returns the sections of the active semester by name, such as "CSE-311 A". */
export async function seedStudies({ courseIds, semesterIds, studentIds }: SeedContext): Promise<Ids> {
  const [courses, teachers, cohorts] = await Promise.all([
    CourseModel.find({ _id: { $in: [...courseIds.values()] } }).lean(),
    TeacherModel.find({ employeeId: { $in: data.teachers.map((item) => item.employeeId) } }).lean(),
    CohortModel.find({ label: { $in: COHORTS } }).lean(),
  ]);
  const creditsOf = new Map(courses.map((course) => [course.code, course.credits]));
  const teacherIds: Ids = new Map(teachers.map((teacher) => [teacher.employeeId, teacher._id]));
  const cohortIds: Ids = new Map(cohorts.map((cohort) => [cohort.label, cohort._id]));
  const demoIds = COHORTS.flatMap((label) => studentIds.get(label) ?? []);
  const students = await StudentModel.find({ studentId: { $in: demoIds } }).sort({ studentId: 1 }).lean();
  const studentsOf = (cohort: string) => students.filter((item) => item.cohort.equals(idFrom(cohortIds, cohort)));

  async function ensureSection(input: {
    semester: Types.ObjectId;
    course: string;
    label: string;
    teacher: string;
    cohort: string | null;
    capacity: number;
    isPast: boolean;
  }) {
    const course = idFrom(courseIds, input.course);
    const section = await SectionModel.findOneAndUpdate(
      { semester: input.semester, course, label: input.label },
      {
        $setOnInsert: {
          teacher: idFrom(teacherIds, input.teacher),
          cohort: input.cohort ? idFrom(cohortIds, input.cohort) : null,
          capacity: input.capacity,
          enrolledCount: 0,
          markDistribution: DEFAULT_MARK_DISTRIBUTION,
          resultStatus: input.isPast ? 'published' : 'draft',
          isArchived: false,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ).lean();
    return { _id: section!._id, course };
  }

  // Past semesters with published results. They decide which prerequisites are passed.
  const seededSections: Types.ObjectId[] = [];
  const enrollments: NewEnrollment[] = [];
  let courseIndex = 0;
  for (const past of data.pastSemesters) {
    const semester = idFrom(semesterIds, past.semester);
    for (const [code, teacher] of past.courses) {
      for (const cohort of COHORTS) {
        const label = cohort.slice(-1);
        const section = await ensureSection({ semester, course: code, label, teacher, cohort, capacity: 40, isPast: true });
        seededSections.push(section._id);
        for (const student of studentsOf(cohort)) {
          const isFailed = student.studentId === data.failedResult.studentId && code === data.failedResult.course;
          enrollments.push({
            student: student._id,
            section: section._id,
            course: section.course,
            semester,
            credits: creditsOf.get(code)!,
            total: isFailed ? 32 : demoTotal(students.indexOf(student), courseIndex),
          });
        }
      }
      courseIndex += 1;
    }
  }

  // The active semester: sections, then the registrations that the demo needs.
  const active = idFrom(semesterIds, university.activeSemester.name);
  const activeIds: Ids = new Map();
  for (const item of data.activeSections) {
    const section = await ensureSection({ ...item, semester: active, isPast: false });
    activeIds.set(`${item.course} ${item.label}`, section._id);
    seededSections.push(section._id);
  }
  const sectionNames = new Map([...activeIds].map(([name, id]) => [id.toString(), name]));
  const current = await EnrollmentModel.find({ semester: active, status: 'enrolled' }, 'student section').lean();
  const wouldClash = (student: Types.ObjectId, section: string) =>
    current.some((item) => {
      const name = sectionNames.get(item.section.toString());
      return item.student.equals(student) && name !== undefined && name !== section && meetsAtSameTime(name, section);
    });
  for (const { section, cohort, fromSerial, toSerial, except = [] } of data.registrations) {
    const code = section.split(' ')[0]!;
    for (const student of studentsOf(cohort)) {
      const { serial } = parseStudentId(student.studentId)!;
      if (serial < fromSerial || serial > toSerial || except.includes(student.studentId)) continue;
      // A course that you registered by hand at the same time wins.
      if (wouldClash(student._id, section)) continue;
      enrollments.push({
        student: student._id,
        section: idFrom(activeIds, section),
        course: idFrom(courseIds, code),
        semester: active,
        credits: creditsOf.get(code)!,
      });
    }
  }
  await ensureEnrollments(enrollments);

  // The demo student could have dropped the course or chosen the other section before.
  const { studentId, section: fixedName } = data.fixedRegistration;
  const fixedStudent = students.find((item) => item.studentId === studentId)!;
  if (wouldClash(fixedStudent._id, fixedName)) {
    console.warn(`${studentId} is not in ${fixedName}, because another registered course meets at the same time.`);
  } else {
    await EnrollmentModel.updateOne(
      { student: fixedStudent._id, course: idFrom(courseIds, fixedName.split(' ')[0]!), semester: active },
      { section: idFrom(activeIds, fixedName), status: 'enrolled' },
    );
  }
  await recountSeats(seededSections);
  await seedRoutines(active, activeIds);
  return activeIds;
}

/** Adds one live routine and one draft with open classes. Skipped when the semester has any routine. */
async function seedRoutines(semester: Types.ObjectId, sectionIds: Ids) {
  if (await RoutineModel.exists({ semester })) {
    console.log('The semester already has a routine, so the demo routines were not added again.');
    return;
  }
  const { week, sections, rooms } = await loadBoardFrame(semester);
  const roomIds: Ids = new Map((await RoomModel.find({ isArchived: false }).lean()).map((room) => [room.name, room._id]));

  const placed: { name: string; slot: number; entry: BoardEntry; teacher: string; cohort: string | null }[] = [];
  for (const item of data.activeSections) {
    const name = `${item.course} ${item.label}`;
    const section = sections.find((entry) => entry.id === idFrom(sectionIds, name).toString());
    const meeting = section?.meetings[0];
    const room = roomIds.get(item.room);
    item.slots.forEach(([day, startPeriod], slot) => {
      const checker = createClashChecker({ week, sections, rooms, entries: placed.map(({ entry }) => entry) });
      const problem =
        section && meeting && room
          ? checker.check({ sectionId: section.id, meetingIndex: 0 }, { day, startPeriod }, room.toString())[0]
          : { message: 'the section or the room is missing' };
      if (!section || !meeting || !room || problem) {
        console.warn(`${name} was left without a place: ${problem?.message}`);
        return;
      }
      placed.push({
        name,
        slot,
        teacher: section.teacher.id,
        cohort: section.cohort?.id ?? null,
        entry: {
          id: `${name}-${slot}`,
          sectionId: section.id,
          meetingIndex: 0,
          roomId: room.toString(),
          day,
          startPeriod,
          length: meeting.length,
          isLocked: false,
        },
      });
    });
  }

  const isListed = (list: readonly [string, number][], name: string, slot: number) =>
    list.some(([section, index]) => section === name && index === slot);
  const toDocs = (routine: Types.ObjectId, isDraft: boolean) =>
    placed
      .filter(({ name, slot }) => !isDraft || !isListed(data.openInDraft, name, slot))
      .map(({ name, slot, teacher, cohort, entry }) => ({
        routine,
        section: entry.sectionId,
        meetingIndex: entry.meetingIndex,
        teacher,
        cohort,
        room: entry.roomId,
        day: entry.day,
        startPeriod: entry.startPeriod,
        length: entry.length,
        isLocked: isDraft && isListed([data.lockedInDraft], name, slot),
        slotKeys: slotKeysFor(entry.day, entry.startPeriod, entry.length),
      }));

  await inTransaction(async (session) => {
    const [live] = await RoutineModel.create([{ semester, status: 'published', publishedAt: new Date() }], { session });
    const [draft] = await RoutineModel.create([{ semester, status: 'draft' }], { session });
    await RoutineEntryModel.insertMany([...toDocs(live!._id, false), ...toDocs(draft!._id, true)], { session });
  });
}
