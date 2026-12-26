import type { Types } from 'mongoose';
import { addDays, weekStart } from '@ums/shared';
import { RoomModel, SemesterModel } from '../modules/academics/academics.models';
import { AuditLogModel } from '../modules/audit/auditLog.model';
import { changeDues } from '../modules/dues/dues.service';
import { ExamModel } from '../modules/exams/exam.model';
import { setExam } from '../modules/exams/exams.service';
import { StudentModel } from '../modules/users/student.model';
import { UserModel } from '../modules/users/user.model';
import { AppError } from '../utils/errors';
import * as data from './data';

/** Plans the exams from the first Sunday after the semester. Skipped when the semester has any exam. */
export async function seedExams(sectionIds: Map<string, Types.ObjectId>) {
  const semester = await SemesterModel.findOne({ isActive: true }).lean();
  if (!semester || (await ExamModel.exists({ semester: semester._id }))) return;
  const firstDay = addDays(weekStart(semester.endDate.toISOString().slice(0, 10)), 7);
  const rooms = await RoomModel.find({ isArchived: false }, 'name').lean();
  for (const { section, day, room } of data.exams) {
    const sectionId = sectionIds.get(section);
    const roomId = rooms.find((item) => item.name === room)?._id;
    if (!sectionId || !roomId) continue;
    try {
      await setExam(sectionId.toString(), {
        ...data.examTime,
        date: addDays(firstDay, day),
        room: roomId.toString(),
      });
    } catch (error) {
      // Your own changes of rooms or sections can make a demo exam impossible.
      if (!(error instanceof AppError)) throw error;
      console.warn(`${section} was left without an exam: ${error.message}`);
    }
  }
}

/** Clears the dues of the demo students except one. A student whose dues were changed before stays as is. */
export async function seedDues(studentIds: string[]) {
  const [admin, changed] = await Promise.all([
    UserModel.findOne({ loginId: 'admin' }, '_id').lean(),
    AuditLogModel.distinct('student', { action: 'dues.change' }),
  ]);
  const students = await StudentModel.find(
    {
      studentId: { $in: studentIds.filter((id) => id !== data.studentWithDues) },
      _id: { $nin: changed },
      duesCleared: { $ne: true },
    },
    '_id',
  ).lean();
  if (!admin || students.length === 0) return;
  await changeDues(admin._id, { students: students.map((item) => item._id.toString()), isCleared: true });
}
