import type { Types } from 'mongoose';
import { calculateCgpa, type MarkPart, type PlannerDto } from '@ums/shared';
import { SemesterModel } from '../academics/academics.models';
import { EnrollmentModel } from '../registration/enrollment.model';
import { requireStudent } from '../registration/registration.service';
import { findPublishedResults, toAttempt } from '../results/published.service';

/** What the planner needs to calculate in the browser. Nothing here says that unpublished marks exist. */
export async function getPlanner(user: Types.ObjectId): Promise<PlannerDto> {
  const student = await requireStudent(user);
  const [published, semester] = await Promise.all([
    findPublishedResults(student._id),
    SemesterModel.findOne({ isActive: true }, 'name').lean(),
  ]);
  const attempts = published.map((item) => ({ ...toAttempt(item), grade: item.grade! }));

  // The query does not read the marks at all.
  const enrollments = semester
    ? await EnrollmentModel.find(
        { student: student._id, semester: semester._id, status: 'enrolled' },
        'credits course section',
      )
        .populate('course', 'code title')
        .populate('section', 'resultStatus markDistribution')
        .lean<
          {
            credits: number;
            course: { _id: Types.ObjectId; code: string; title: string };
            section: { resultStatus: string; markDistribution: MarkPart[] };
          }[]
        >()
    : [];
  return {
    semester: semester?.name ?? null,
    cgpa: calculateCgpa(attempts),
    attempts,
    courses: enrollments
      .filter((item) => item.section.resultStatus !== 'published')
      .map(({ credits, course, section }) => ({
        courseId: course._id.toString(),
        code: course.code,
        title: course.title,
        credits,
        parts: section.markDistribution.map(({ name, max }) => ({ name, max })),
      }))
      .sort((a, b) => a.code.localeCompare(b.code)),
  };
}
