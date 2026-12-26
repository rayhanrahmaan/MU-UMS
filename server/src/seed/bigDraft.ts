import type { Types } from 'mongoose';
import { DEFAULT_MARK_DISTRIBUTION } from '@ums/shared';
import { CohortModel, CourseModel, SemesterModel } from '../modules/academics/academics.models';
import { RoutineModel } from '../modules/routine/routine.model';
import { SectionModel } from '../modules/sections/section.model';
import { TeacherModel } from '../modules/users/teacher.model';
import * as data from './data';

/**
 * Prepares the demo of the routine generator: a later semester with 6 cohorts, 60 weekly classes and an
 * empty draft. The active semester stays as it is. Records that exist keep your changes.
 */
export async function seedBigDraft() {
  const { semester: name, sections } = data.bigDraft;
  const semester = await SemesterModel.findOne({ name }, '_id').lean();
  if (!semester) return;
  const [courses, teachers, cohorts] = await Promise.all([
    CourseModel.find({}, 'code').lean(),
    TeacherModel.find({}, 'employeeId').lean(),
    CohortModel.find({}, 'label').lean(),
  ]);
  const idsOf = <T extends { _id: Types.ObjectId }>(items: T[], key: keyof T) =>
    new Map(items.map((item) => [String(item[key]), item._id]));
  const courseIds = idsOf(courses, 'code');
  const teacherIds = idsOf(teachers, 'employeeId');
  const cohortIds = idsOf(cohorts, 'label');

  for (const [cohort, label, list] of sections) {
    for (const [code, employeeId] of list) {
      const course = courseIds.get(code);
      const teacher = teacherIds.get(employeeId);
      const cohortId = cohortIds.get(cohort);
      if (!course || !teacher || !cohortId) continue;
      await SectionModel.updateOne(
        { semester: semester._id, course, label },
        {
          $setOnInsert: {
            teacher,
            cohort: cohortId,
            capacity: 40,
            enrolledCount: 0,
            markDistribution: DEFAULT_MARK_DISTRIBUTION,
            resultStatus: 'draft',
            isArchived: false,
          },
        },
        { upsert: true, runValidators: true },
      );
    }
  }
  if (!(await RoutineModel.exists({ semester: semester._id }))) {
    await RoutineModel.create({ semester: semester._id, status: 'draft' });
  }
}
