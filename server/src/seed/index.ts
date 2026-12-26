import type { Model, Types } from 'mongoose';
import { university, windowState, type Role } from '@ums/shared';
import { connectDatabase, disconnectDatabase } from '../config/db';
import {
  CohortModel,
  CourseModel,
  DepartmentModel,
  ProgramModel,
  RoomModel,
  SemesterModel,
} from '../modules/academics/academics.models';
import { activateSemester, semesterName } from '../modules/academics/academics.service';
import { StudentModel } from '../modules/users/student.model';
import { TeacherModel } from '../modules/users/teacher.model';
import { UserModel } from '../modules/users/user.model';
import { hashPassword } from '../utils/password';
import { seedAttendance } from './attendance';
import * as data from './data';
import { seedBigDraft } from './bigDraft';
import { printDemoLogins, readDemoPasswords, requireOwnDatabase } from './demoLogins';
import { seedDues, seedExams } from './exams';
import { seedMarks } from './marks';
import { seedNotices } from './notices';
import { seedStudies } from './studies';
import { seedTranscript } from './transcript';

type Ids = Map<string, Types.ObjectId>;

/** Creates the record when it is missing. A record that exists keeps every change you made. */
async function ensure(model: Model<any>, key: Record<string, unknown>, values: object): Promise<Types.ObjectId> {
  const doc = await model.findOneAndUpdate(
    key,
    { $setOnInsert: values },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );
  return doc._id;
}

function idFrom(ids: Ids, key: string): Types.ObjectId {
  const id = ids.get(key);
  if (!id) throw new Error(`The seed data refers to "${key}", which does not exist`);
  return id;
}

/** The demo needs an open registration window. Dates that are open already stay as they are. */
async function openRegistration(id: Types.ObjectId) {
  const semester = await SemesterModel.findById(id).lean();
  if (windowState(semester!.registrationOpensAt, semester!.registrationClosesAt) === 'open') return;
  const day = 86_400_000;
  await SemesterModel.updateOne(
    { _id: id },
    { registrationOpensAt: new Date(Date.now() - day), registrationClosesAt: new Date(Date.now() + 30 * day) },
  );
}

async function seedAcademics() {
  const departmentIds: Ids = new Map();
  for (const { short, name, idCode } of university.departments) {
    const values = idCode ? { name, idCode } : { name };
    departmentIds.set(short, await ensure(DepartmentModel, { short }, values));
  }

  const programIds: Ids = new Map();
  for (const { name, department, totalCredits } of data.programs) {
    const values = { department: idFrom(departmentIds, department), totalCredits };
    programIds.set(name, await ensure(ProgramModel, { name }, values));
  }

  const courseIds: Ids = new Map();
  for (const { code, department, prerequisites = [], ...course } of data.courses) {
    const values = {
      ...course,
      department: idFrom(departmentIds, department),
      prerequisites: prerequisites.map((item) => idFrom(courseIds, item)),
    };
    courseIds.set(code, await ensure(CourseModel, { code }, values));
  }

  for (const { name, ...room } of data.rooms) await ensure(RoomModel, { name }, room);

  const semesterIds: Ids = new Map();
  for (const { term, year, startDate, endDate, opensAt, closesAt } of data.semesters) {
    const name = semesterName(term, year);
    const id = await ensure(SemesterModel, { name }, {
      term,
      year,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      registrationOpensAt: new Date(`${opensAt}T09:00:00+06:00`),
      registrationClosesAt: new Date(`${closesAt}T23:59:00+06:00`),
      maxCredits: 21,
      workingDays: university.workingDays,
      periods: university.periods,
    });
    semesterIds.set(name, id);
    if (name === university.activeSemester.name) {
      await activateSemester(id.toString());
      await openRegistration(id);
    }
  }
  return { departmentIds, programIds, courseIds, semesterIds };
}

async function seedPeople(
  { departmentIds, programIds }: { departmentIds: Ids; programIds: Ids },
  passwords: Map<string, string>,
) {
  const hashes = new Map<string, string>();
  for (const [loginId, password] of passwords) hashes.set(loginId, await hashPassword(password));
  /** An account that exists keeps its password and its activation. A new one without a password is not activated. */
  const saveUser = (loginId: string, email: string, role: Role, name: string | null = null) => {
    const passwordHash = hashes.get(loginId) ?? null;
    return ensure(UserModel, { loginId }, { email, role, name, passwordHash, needsActivation: passwordHash === null });
  };

  for (const { loginId, name, email, role } of data.officeUsers) {
    // There can be only one of each. If you gave the account another login ID, it stays as it is.
    if (await UserModel.exists({ role, loginId: { $ne: loginId } })) continue;
    const user = await saveUser(loginId, email, role, name);
    // Older accounts have no name. A name that you changed stays.
    await UserModel.updateOne({ _id: user, name: null }, { name });
  }

  for (const { employeeId, name, department } of data.teachers) {
    const loginId = employeeId.toLowerCase();
    const user = await saveUser(loginId, `${loginId}@example.com`, 'teacher');
    await ensure(TeacherModel, { employeeId }, { user, name, department: idFrom(departmentIds, department) });
  }

  // An empty list is filled once more on the next run. Your own choices stay.
  for (const { employeeId, slots } of data.unavailable) {
    await TeacherModel.updateOne({ employeeId, unavailableSlots: { $size: 0 } }, { unavailableSlots: slots });
  }

  const { idCode } = university.departments[0]!;
  const idFor = (intake: string, serial: number) => `${intake}-${idCode}-${String(serial).padStart(3, '0')}`;
  const studentIds = new Map<string, string[]>();
  let nameIndex = 0;
  for (const { label, batch, size, program, intake, firstSerial, students } of data.cohorts) {
    const programId = idFrom(programIds, program);
    const cohort = await ensure(CohortModel, { label }, { batch, size, program: programId });
    studentIds.set(label, []);
    for (let offset = 0; offset < students; offset += 1) {
      const studentId = idFor(intake, firstSerial + offset);
      const user = await saveUser(studentId, `${studentId}@example.com`, 'student');
      await ensure(StudentModel, { studentId }, {
        user,
        name: data.studentName(nameIndex),
        program: programId,
        cohort,
      });
      studentIds.get(label)!.push(studentId);
      nameIndex += 1;
    }
  }

  for (const { cohort: label, firstSerial, students } of data.moreStudents) {
    const { intake } = data.cohorts.find((item) => item.label === label)!;
    const cohort = (await CohortModel.findOne({ label }).lean())!;
    let serial = firstSerial;
    for (let added = 0; added < students; serial += 1) {
      const studentId = idFor(intake, serial);
      const email = `${studentId}@example.com`;
      // You may have added a student with this ID by hand. That student stays, and the next ID is used.
      const isTaken = await UserModel.exists({
        $or: [
          { loginId: studentId, email: { $ne: email } },
          { email, loginId: { $ne: studentId } },
        ],
      });
      if (isTaken) continue;
      const user = await saveUser(studentId, email, 'student');
      await ensure(StudentModel, { studentId }, {
        user,
        name: data.studentName(nameIndex),
        program: cohort.program,
        cohort: cohort._id,
      });
      studentIds.get(label)!.push(studentId);
      nameIndex += 1;
      added += 1;
    }
  }
  return studentIds;
}

const passwords = readDemoPasswords();

try {
  await connectDatabase();
  requireOwnDatabase();
  const academics = await seedAcademics();
  const studentIds = await seedPeople(academics, passwords);
  const activeSections = await seedStudies({ ...academics, studentIds });
  await seedAttendance(activeSections);
  await seedMarks(activeSections);
  await seedBigDraft();
  await seedExams(activeSections);
  await seedDues([...studentIds.values()].flat());
  await seedTranscript();
  await seedNotices(activeSections);
  const studentCount = [...studentIds.values()].flat().length;
  console.log(`Demo data is ready: ${data.teachers.length} teachers and ${studentCount} students.`);
  printDemoLogins();
  console.log('Accounts that existed before kept their password. "npm run seed:passwords" applies the demo passwords to them.');
} catch (error) {
  console.error('Seeding failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
