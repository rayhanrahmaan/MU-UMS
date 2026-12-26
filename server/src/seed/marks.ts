import type { Types } from 'mongoose';
import { addMarks } from '@ums/shared';
import { EnrollmentModel } from '../modules/registration/enrollment.model';
import { SectionModel } from '../modules/sections/section.model';
import * as data from './data';
import { demoTotal, splitMarks } from './studies';

/** Fills most marks of one section. Skipped when the section has any mark or is no longer a draft. */
export async function seedMarks(sectionIds: Map<string, Types.ObjectId>) {
  const { section: name, openPart, openStudents } = data.startedMarks;
  const section = await SectionModel.findById(sectionIds.get(name)).lean();
  if (!section || section.resultStatus !== 'draft') return;
  if (await EnrollmentModel.exists({ section: section._id, 'marks.0': { $exists: true } })) return;
  const parts = section.markDistribution;
  const isDefault = splitMarks(0).every((mark, index) => parts[index]?.name === mark.name);
  if (!isDefault || parts.length !== splitMarks(0).length) return;

  const enrollments = await EnrollmentModel.find({ section: section._id, status: 'enrolled' })
    .populate('student', 'studentId')
    .lean<{ _id: Types.ObjectId; student: { studentId: string } }[]>();
  enrollments.sort((a, b) => a.student.studentId.localeCompare(b.student.studentId));
  if (enrollments.length === 0) return;

  await EnrollmentModel.bulkWrite(
    enrollments.map(({ _id }, index) => {
      const isOpen = index >= enrollments.length - openStudents;
      const marks = splitMarks(demoTotal(index, 9)).filter((mark) => !isOpen || mark.name !== openPart);
      const { total, band } = addMarks(marks.map((mark) => mark.score));
      return {
        updateOne: {
          filter: { _id },
          update: {
            $set: {
              marks,
              total: isOpen ? null : total,
              grade: isOpen ? null : band!.grade,
              gradePoint: isOpen ? null : band!.point,
            },
          },
        },
      };
    }),
  );
}
