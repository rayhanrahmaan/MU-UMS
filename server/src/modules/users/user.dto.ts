import type { Types } from 'mongoose';
import type { AccountStatus, Ref, StudentProfile, TeacherProfile, UserDto } from '@ums/shared';
import type { User } from './user.model';
import { StudentModel, type Student } from './student.model';
import { TeacherModel, type Teacher } from './teacher.model';

type Named = { _id: Types.ObjectId; name: string };
type Labelled = { _id: Types.ObjectId; label: string };
export type StudentWithRefs = Omit<Student, 'program' | 'cohort'> & { program: Named; cohort: Labelled };
export type TeacherWithRefs = Omit<Teacher, 'department'> & { department: Named };

const ref = (id: Types.ObjectId, label: string): Ref => ({ id: id.toString(), label });

const toStudentProfile = (student: StudentWithRefs): StudentProfile => ({
  id: student._id.toString(),
  studentId: student.studentId,
  name: student.name,
  program: ref(student.program._id, student.program.name),
  cohort: ref(student.cohort._id, student.cohort.label),
  duesCleared: student.duesCleared,
});

const toTeacherProfile = (teacher: TeacherWithRefs): TeacherProfile => ({
  id: teacher._id.toString(),
  employeeId: teacher.employeeId,
  name: teacher.name,
  department: ref(teacher.department._id, teacher.department.name),
  maxPeriodsPerDay: teacher.maxPeriodsPerDay,
  unavailableSlots: teacher.unavailableSlots ?? [],
});

export const accountStatus = (user: Pick<User, 'isActive' | 'needsActivation'>): AccountStatus => {
  if (!user.isActive) return 'deactivated';
  return user.needsActivation ? 'not_activated' : 'active';
};

/** Loads the student and teacher profiles for a list of users with two queries. */
export async function toUserDtos(users: User[]): Promise<UserDto[]> {
  const ids = users.map((user) => user._id);
  const [students, teachers] = await Promise.all([
    StudentModel.find({ user: { $in: ids } })
      .populate('program', 'name')
      .populate('cohort', 'label')
      .lean<StudentWithRefs[]>(),
    TeacherModel.find({ user: { $in: ids } }).populate('department', 'name').lean<TeacherWithRefs[]>(),
  ]);
  const studentByUser = new Map(students.map((student) => [student.user.toString(), student]));
  const teacherByUser = new Map(teachers.map((teacher) => [teacher.user.toString(), teacher]));

  return users.map((user) => {
    const id = user._id.toString();
    const student = studentByUser.get(id);
    const teacher = teacherByUser.get(id);
    return {
      id,
      email: user.email,
      loginId: user.loginId,
      role: user.role,
      name: student?.name ?? teacher?.name ?? user.name ?? user.loginId,
      status: accountStatus(user),
      mustChangePassword: user.mustChangePassword,
      student: student ? toStudentProfile(student) : null,
      teacher: teacher ? toTeacherProfile(teacher) : null,
    };
  });
}

export async function toUserDto(user: User): Promise<UserDto> {
  const [dto] = await toUserDtos([user]);
  return dto!;
}
