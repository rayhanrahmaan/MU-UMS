import type { Types } from 'mongoose';
import type { AdmitCardCourse, AdmitCardDto, AdmitCardState } from '@ums/shared';
import { renderAdmitCard } from '../../documents/admitCard.pdf';
import { AppError } from '../../utils/errors';
import { CohortModel, ProgramModel, SemesterModel } from '../academics/academics.models';
import { findExams } from '../exams/exams.service';
import { EnrollmentModel } from '../registration/enrollment.model';
import { requireStudent } from '../registration/registration.service';
import type { Student } from '../users/student.model';

/** Why the card is locked, in words for the student. */
const lockReasons: Record<Exclude<AdmitCardState, 'ready'>, string> = {
  dues: 'Your dues are not cleared, so the admit card is locked. Contact the accounts office',
  no_semester: 'No semester is active now',
  no_courses: 'You have no registered course in this semester',
  no_exams: 'The exam schedule is not published yet',
};

const sortKey = ({ exam }: AdmitCardCourse) => (exam ? `${exam.date} ${exam.start}` : '9');

async function buildCard(student: Student): Promise<AdmitCardDto> {
  const semester = await SemesterModel.findOne({ isActive: true }, 'name').lean();
  const { duesCleared } = student;
  const locked = (state: AdmitCardState): AdmitCardDto => ({
    state,
    semester: semester?.name ?? null,
    duesCleared,
    courses: [],
  });
  if (!duesCleared) return locked('dues');
  if (!semester) return locked('no_semester');

  const enrollments = await EnrollmentModel.find(
    { student: student._id, semester: semester._id, status: 'enrolled' },
    'section course',
  )
    .populate('section', 'label')
    .populate('course', 'code title')
    .lean<{ section: { _id: Types.ObjectId; label: string }; course: { code: string; title: string } }[]>();
  if (enrollments.length === 0) return locked('no_courses');

  const exams = await findExams(enrollments.map((item) => item.section._id));
  if (exams.size === 0) return locked('no_exams');
  const courses = enrollments.map(({ section, course }): AdmitCardCourse => {
    const exam = exams.get(section._id.toString());
    return {
      name: `${course.code} ${section.label}`,
      title: course.title,
      exam: exam ? { date: exam.date, start: exam.start, end: exam.end, room: exam.room.name } : null,
    };
  });
  courses.sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || a.name.localeCompare(b.name));
  return { state: 'ready', semester: semester.name, duesCleared, courses };
}

export const getAdmitCard = async (user: Types.ObjectId): Promise<AdmitCardDto> =>
  buildCard(await requireStudent(user));

/** The PDF is made at each download, so it always holds the newest schedule. */
export async function getAdmitCardPdf(user: Types.ObjectId): Promise<{ name: string; pdf: Buffer }> {
  const student = await requireStudent(user);
  const { state, semester, courses } = await buildCard(student);
  if (state !== 'ready') throw new AppError(403, 'ADMIT_CARD_LOCKED', lockReasons[state]);
  const [program, cohort] = await Promise.all([
    ProgramModel.findById(student.program, 'name').lean(),
    CohortModel.findById(student.cohort, 'label batch').lean(),
  ]);
  const pdf = await renderAdmitCard({
    semester: semester!,
    student: {
      name: student.name,
      studentId: student.studentId,
      program: program!.name,
      batch: cohort!.batch,
      cohort: cohort!.label,
    },
    courses,
    printedAt: new Date(),
  });
  return { name: `Admit-card-${student.studentId}`, pdf };
}
