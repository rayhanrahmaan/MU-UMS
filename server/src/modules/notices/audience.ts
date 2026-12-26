import type { Types } from 'mongoose';
import type { CurrentUser } from '../../middleware/auth';
import { ProgramModel } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import { SectionModel } from '../sections/section.model';
import { StudentModel } from '../users/student.model';
import { TeacherModel } from '../users/teacher.model';
import type { Notice } from './notice.model';

/** Notices that are shown now. */
export const isShown = () => ({ isArchived: false, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] });

async function findOwnGroups({ id, role }: CurrentUser) {
  if (role === 'student') {
    const student = await StudentModel.findOne({ user: id }, 'program').lean();
    if (!student) return { departments: [], sections: [] };
    const [program, sections] = await Promise.all([
      ProgramModel.findById(student.program, 'department').lean(),
      EnrollmentModel.distinct('section', { student: student._id, status: 'enrolled' }),
    ]);
    return { departments: program ? [program.department] : [], sections };
  }
  if (role === 'teacher') {
    const teacher = await TeacherModel.findOne({ user: id }, 'department').lean();
    if (!teacher) return { departments: [], sections: [] };
    return { departments: [teacher.department], sections: await SectionModel.distinct('_id', { teacher: teacher._id }) };
  }
  return { departments: [], sections: [] };
}

/** The notices that a user may read. Each read and each "mark as read" uses this filter. */
export async function visibleTo(user: CurrentUser): Promise<Record<string, unknown>> {
  const { departments, sections } = await findOwnGroups(user);
  return {
    $and: [
      isShown(),
      {
        $or: [
          { audience: { $in: ['public', 'everyone'] } },
          { audience: 'role', role: user.role },
          { audience: 'department', department: { $in: departments } },
          { audience: 'section', section: { $in: sections } },
        ],
      },
    ],
  };
}

/** The accounts that get a department or section notice, for the live message. */
export async function findReaders({ audience, department, section }: Notice): Promise<Types.ObjectId[]> {
  if (audience === 'department') {
    const programs = await ProgramModel.distinct('_id', { department });
    const [students, teachers] = await Promise.all([
      StudentModel.distinct('user', { program: { $in: programs } }),
      TeacherModel.distinct('user', { department }),
    ]);
    return [...students, ...teachers];
  }
  const [enrolled, target] = await Promise.all([
    EnrollmentModel.distinct('student', { section, status: 'enrolled' }),
    SectionModel.findById(section, 'teacher').lean(),
  ]);
  const [students, teachers] = await Promise.all([
    StudentModel.distinct('user', { _id: { $in: enrolled } }),
    TeacherModel.distinct('user', { _id: target?.teacher }),
  ]);
  return [...students, ...teachers];
}
