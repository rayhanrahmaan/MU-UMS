import type { Model, Types } from 'mongoose';
import { portalForRole, university, type Role } from '@ums/shared';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { isProduction } from '../config/env';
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
import * as data from './data';

type Ids = Map<string, Types.ObjectId>;

/** Creates the record, or resets it to the demo values when it exists. Other records stay untouched. */
async function upsert(model: Model<any>, key: Record<string, unknown>, values: object): Promise<Types.ObjectId> {
  const doc = await model.findOneAndUpdate(
    key,
    { $set: values },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );
  return doc._id;
}

function idFrom(ids: Ids, key: string): Types.ObjectId {
  const id = ids.get(key);
  if (!id) throw new Error(`The seed data refers to "${key}", which does not exist`);
  return id;
}

async function seedAcademics() {
  const departmentIds: Ids = new Map();
  for (const { short, name, idCode } of university.departments) {
    // Codes that an admin added later are kept.
    const values = idCode ? { name, idCode } : { name };
    departmentIds.set(short, await upsert(DepartmentModel, { short }, values));
  }

  const programIds: Ids = new Map();
  for (const { name, department, totalCredits } of data.programs) {
    const values = { department: idFrom(departmentIds, department), totalCredits };
    programIds.set(name, await upsert(ProgramModel, { name }, values));
  }

  const courseIds: Ids = new Map();
  for (const { code, department, prerequisites = [], ...course } of data.courses) {
    const values = {
      ...course,
      department: idFrom(departmentIds, department),
      prerequisites: prerequisites.map((item) => idFrom(courseIds, item)),
    };
    courseIds.set(code, await upsert(CourseModel, { code }, values));
  }

  for (const { name, ...room } of data.rooms) await upsert(RoomModel, { name }, room);

  for (const { term, year, startDate, endDate, opensAt, closesAt } of data.semesters) {
    const name = semesterName(term, year);
    const id = await upsert(SemesterModel, { name }, {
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
    if (name === university.activeSemester.name) await activateSemester(id.toString());
  }
  return { departmentIds, programIds };
}

async function seedPeople({ departmentIds, programIds }: { departmentIds: Ids; programIds: Ids }) {
  const passwordHash = await hashPassword(data.DEMO_PASSWORD);
  const saveUser = (loginId: string, email: string, role: Role, mustChangePassword = false) =>
    upsert(UserModel, { loginId }, { email, role, passwordHash, mustChangePassword, isActive: true });

  for (const { loginId, email, role } of data.officeUsers) await saveUser(loginId, email, role);

  for (const { employeeId, name, department } of data.teachers) {
    const loginId = employeeId.toLowerCase();
    const user = await saveUser(loginId, `${loginId}@example.com`, 'teacher');
    await upsert(TeacherModel, { employeeId }, { user, name, department: idFrom(departmentIds, department) });
  }

  let nameIndex = 0;
  for (const { label, batch, size, program, intake, firstSerial, students } of data.cohorts) {
    const programId = idFrom(programIds, program);
    const cohort = await upsert(CohortModel, { label }, { batch, size, program: programId });
    const { idCode } = university.departments[0]!;
    for (let offset = 0; offset < students; offset += 1) {
      const studentId = `${intake}-${idCode}-${String(firstSerial + offset).padStart(3, '0')}`;
      // The second student shows the forced password change at first login.
      const user = await saveUser(studentId, `${studentId}@example.com`, 'student', nameIndex === 1);
      await upsert(StudentModel, { studentId }, {
        user,
        name: data.studentName(nameIndex),
        program: programId,
        cohort,
      });
      nameIndex += 1;
    }
  }
  return nameIndex;
}

if (isProduction && process.env.ALLOW_DEMO_SEED !== 'true') {
  console.error('Demo accounts share a public password. Set ALLOW_DEMO_SEED=true to seed in production anyway.');
  process.exit(1);
}

try {
  await connectDatabase();
  const studentCount = await seedPeople(await seedAcademics());
  console.log(`Demo data is ready: ${data.teachers.length} teachers and ${studentCount} students.`);
  console.log(`Password for every demo account: ${data.DEMO_PASSWORD}`);
  const examples: [Role, string][] = [
    ['admin', 'admin'],
    ['staff', 'registrar'],
    ['teacher', 't-1001'],
    ['student', '232-115-001'],
  ];
  for (const [role, loginId] of examples) console.log(`  ${portalForRole(role)} tab: ${loginId} (${role})`);
} catch (error) {
  console.error('Seeding failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
