import type { ClientSession, Types } from 'mongoose';
import type { z } from 'zod';
import type { IssuedCredential, Page, UserDto } from '@ums/shared';
import { inTransaction } from '../../config/db';
import { disconnectUser } from '../../sockets/io';
import { conflict, invalidField, notFound } from '../../utils/errors';
import { createTemporaryPassword, hashPassword } from '../../utils/password';
import { escapeRegex } from '../../utils/validation';
import { CohortModel, DepartmentModel } from '../academics/academics.models';
import { endAllSessions } from '../auth/token.service';
import { createAccounts } from './account.service';
import { StudentModel } from './student.model';
import { findStudentIdProblem, loadCohortDepartments } from './studentId.rules';
import { TeacherModel } from './teacher.model';
import { toUserDto, toUserDtos } from './user.dto';
import { UserModel, type User } from './user.model';
import * as schemas from './users.schema';

export async function listUsers(query: schemas.ListUsersQuery): Promise<Page<UserDto>> {
  const { roles, status, search, page, pageSize } = query;
  const filter: Record<string, unknown> = { role: { $in: roles } };
  if (status !== 'all') filter.isActive = status === 'active';
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    const [students, teachers] = await Promise.all([
      StudentModel.distinct('user', { name: pattern }),
      TeacherModel.distinct('user', { name: pattern }),
    ]);
    filter.$or = [{ loginId: pattern }, { email: pattern }, { name: pattern }, { _id: { $in: [...students, ...teachers] } }];
  }
  const [users, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ loginId: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean<User[]>(),
    UserModel.countDocuments(filter),
  ]);
  return { items: await toUserDtos(users), total, page, pageSize };
}

/** Loads a cohort and checks the student ID against its department. */
async function requireCohortFor(studentId: string, cohortId: string) {
  const cohort = await CohortModel.findOne({ _id: cohortId, isArchived: false }).lean();
  if (!cohort) throw invalidField('cohort', 'Choose a cohort that is not archived');
  const department = (await loadCohortDepartments([cohort])).get(cohort._id.toString());
  const problem = findStudentIdProblem(studentId, department);
  if (problem) throw invalidField('studentId', problem);
  return cohort;
}

async function requireDepartment(id: string) {
  const department = await DepartmentModel.findOne({ _id: id, isArchived: false }).lean();
  if (!department) throw invalidField('department', 'Choose a department that is not archived');
  return department;
}

export async function createStudent(
  input: z.output<typeof schemas.createStudentSchema>,
): Promise<IssuedCredential> {
  const cohort = await requireCohortFor(input.studentId, input.cohort);
  const [credential] = await createAccounts([
    {
      role: 'student',
      loginId: input.studentId,
      email: input.email,
      profile: { studentId: input.studentId, name: input.name, cohort: cohort._id, program: cohort.program },
    },
  ]);
  return credential!;
}

export async function createTeacher(
  input: z.output<typeof schemas.createTeacherSchema>,
): Promise<IssuedCredential> {
  const { employeeId, name, email, maxPeriodsPerDay, unavailableSlots } = input;
  const department = await requireDepartment(input.department);
  const [credential] = await createAccounts([
    {
      role: 'teacher',
      loginId: employeeId.toLowerCase(),
      email,
      profile: { employeeId, name, department: department._id, maxPeriodsPerDay, unavailableSlots },
    },
  ]);
  return credential!;
}

export async function createOfficeUser(
  input: z.output<typeof schemas.createOfficeUserSchema>,
): Promise<IssuedCredential> {
  const { loginId, name, email, role } = input;
  const [credential] = await createAccounts([{ loginId, email, role, profile: { name } }]);
  return credential!;
}

export async function updateUser(id: string, body: unknown): Promise<UserDto> {
  const user = await UserModel.findById(id).lean<User>();
  if (!user) throw notFound('User');

  let email: string;
  let { name } = user;
  let saveProfile: (session: ClientSession) => Promise<unknown> = async () => undefined;

  if (user.role === 'student') {
    const input = schemas.updateStudentSchema.parse(body);
    const student = await StudentModel.findOne({ user: id }).lean();
    if (!student) throw notFound('Student');
    const cohort = await requireCohortFor(student.studentId, input.cohort);
    email = input.email;
    saveProfile = (session) =>
      StudentModel.updateOne(
        { _id: student._id },
        { name: input.name, cohort: cohort._id, program: cohort.program },
        { session },
      );
  } else if (user.role === 'teacher') {
    const input = schemas.updateTeacherSchema.parse(body);
    const department = await requireDepartment(input.department);
    email = input.email;
    saveProfile = (session) =>
      TeacherModel.updateOne(
        { user: id },
        {
          name: input.name,
          department: department._id,
          maxPeriodsPerDay: input.maxPeriodsPerDay,
          unavailableSlots: input.unavailableSlots,
        },
        { session },
      );
  } else {
    ({ name, email } = schemas.updateOfficeUserSchema.parse(body));
  }

  await inTransaction(async (session) => {
    await UserModel.updateOne({ _id: id }, { email, name }, { session });
    await saveProfile(session);
  });
  return toUserDto({ ...user, email, name });
}

export async function setUserActive(actor: Types.ObjectId, id: string, isActive: boolean): Promise<UserDto> {
  if (!isActive && actor.equals(id)) throw conflict('You cannot deactivate your own account');
  const user = await UserModel.findByIdAndUpdate(id, { isActive }, { returnDocument: 'after' }).lean<User>();
  if (!user) throw notFound('User');
  if (!isActive) {
    await endAllSessions(user._id);
    disconnectUser(id);
  }
  return toUserDto(user);
}

export async function resetPassword(actor: Types.ObjectId, id: string): Promise<IssuedCredential> {
  if (actor.equals(id)) throw conflict('Use "Change password" for your own account');
  const temporaryPassword = createTemporaryPassword();
  const user = await UserModel.findByIdAndUpdate(
    id,
    { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
    { returnDocument: 'after' },
  ).lean<User>();
  if (!user) throw notFound('User');
  await endAllSessions(user._id);
  disconnectUser(id);
  const { name, loginId, email } = await toUserDto(user);
  return { name, loginId, email, temporaryPassword };
}
