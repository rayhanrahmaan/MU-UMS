import type { ClientSession, Types } from 'mongoose';
import {
  addMarks,
  findScoreProblem,
  RESULT_STEPS,
  type AuditEntryDto,
  type MarkInput,
  type MarksheetDto,
  type MarksheetRow,
  type Page,
  type ResultAction,
  type ResultStatus,
  type SectionResultDto,
} from '@ums/shared';
import { inTransaction } from '../../config/db';
import type { CurrentUser } from '../../middleware/auth';
import { AppError, badRequest, conflict, forbidden } from '../../utils/errors';
import { listAuditEntries, logChanges, type NewAuditEntry } from '../audit/audit.service';
import { EnrollmentModel, type Enrollment } from '../registration/enrollment.model';
import { findActiveSections, requireSection, toSectionName, type NamedSection } from '../sections/access';
import { SectionModel, type Section } from '../sections/section.model';
import { supersedeChanged } from '../transcripts/supersede.service';
import { TeacherModel } from '../users/teacher.model';

type Marks = Pick<Enrollment, 'marks'>;

const scoresOf = ({ marks }: Marks, parts: Section['markDistribution']) =>
  parts.map(({ name }) => marks.find((mark) => mark.name === name)?.score ?? null);

function toResultDto(section: NamedSection, teacher: string, enrollments: Marks[]): SectionResultDto {
  const all = enrollments.map((item) => scoresOf(item, section.markDistribution));
  const parts = section.markDistribution.map(({ name, max }, index) => ({
    name,
    max,
    entered: all.filter((scores) => scores[index] !== null).length,
  }));
  return {
    section: toSectionName(section),
    teacher,
    status: section.resultStatus,
    studentCount: enrollments.length,
    parts,
    missing: parts.reduce((sum, part) => sum + enrollments.length - part.entered, 0),
  };
}

/** Progress of every section that the user is responsible for. */
export async function listSectionResults(user: CurrentUser): Promise<SectionResultDto[]> {
  const sections = await findActiveSections(user);
  const [teachers, enrollments] = await Promise.all([
    TeacherModel.find({ _id: { $in: sections.map((item) => item.teacher) } }, 'name').lean(),
    EnrollmentModel.find(
      { section: { $in: sections.map((item) => item._id) }, status: 'enrolled' },
      'section marks',
    ).lean(),
  ]);
  const nameOf = new Map(teachers.map((teacher) => [teacher._id.toString(), teacher.name]));
  return sections.map((section) =>
    toResultDto(
      section,
      nameOf.get(section.teacher.toString()) ?? '',
      enrollments.filter((item) => item.section.equals(section._id)),
    ),
  );
}

export async function getMarksheet(user: CurrentUser, id: string): Promise<MarksheetDto> {
  const section = await requireSection(user, id);
  const [teacher, enrollments] = await Promise.all([
    TeacherModel.findById(section.teacher, 'name').lean(),
    EnrollmentModel.find({ section: section._id, status: 'enrolled' }, 'student marks')
      .populate('student', 'studentId name')
      .lean<(Marks & { _id: Types.ObjectId; student: { studentId: string; name: string } })[]>(),
  ]);
  const rows: MarksheetRow[] = enrollments
    .map((item) => ({
      enrollment: item._id.toString(),
      studentId: item.student.studentId,
      name: item.student.name,
      scores: scoresOf(item, section.markDistribution),
    }))
    .sort((a, b) => a.studentId.localeCompare(b.studentId));
  return { ...toResultDto(section, teacher?.name ?? '', enrollments), rows };
}

/**
 * Checks the status and raises the marks revision of the section. Saving marks and changing the status
 * write to the same record, so MongoDB runs them one after another. No mark slips in after a submit.
 */
const lockSection = (id: Types.ObjectId, from: ResultStatus[], change: object, session: ClientSession) =>
  // Returns the record as it was before, so the log can name the old status.
  SectionModel.findOneAndUpdate(
    { _id: id, resultStatus: { $in: from } },
    { ...change, $inc: { marksRevision: 1 } },
    { session, returnDocument: 'before' },
  ).lean<Section>();

export async function saveMarks(user: CurrentUser, id: string, inputs: MarkInput[]): Promise<void> {
  const { _id } = await requireSection(user, id);
  await inTransaction(async (session) => {
    const section = await lockSection(_id, ['draft'], {}, session);
    if (!section) throw new AppError(409, 'RESULTS_LOCKED', 'The marks are submitted, so they cannot change');

    const enrollments = await EnrollmentModel.find({
      _id: { $in: inputs.map((item) => item.enrollment) },
      section: _id,
      status: 'enrolled',
    }).session(session);
    const changes: NewAuditEntry[] = [];
    const enrollmentOf = new Map(enrollments.map((item) => [item._id.toString(), item]));

    for (const { enrollment: enrollmentId, part: name, score } of inputs) {
      const enrollment = enrollmentOf.get(enrollmentId.toLowerCase());
      if (!enrollment) throw badRequest('A student is no longer registered in this section. Reload the page');
      const part = section.markDistribution.find((item) => item.name === name);
      if (!part) throw badRequest('The parts of the marks have changed. Reload the page');
      const problem = score === null ? null : findScoreProblem(score, part.max);
      if (problem) throw badRequest(`${name}: ${problem}`);

      const before = enrollment.marks.find((mark) => mark.name === name)?.score ?? null;
      if (before === score) continue;
      changes.push({
        actor: user.id,
        action: 'marks.change',
        section: _id,
        student: enrollment.student,
        part: name,
        before,
        after: score,
      });
      const others = enrollment.marks
        .filter((mark) => mark.name !== name)
        .map((mark) => ({ name: mark.name, score: mark.score }));
      enrollment.marks = score === null ? others : [...others, { name, score }];
    }
    for (const enrollment of enrollments) {
      // The result exists only when every part is entered.
      const { total, band, isComplete } = addMarks(scoresOf(enrollment, section.markDistribution));
      enrollment.total = isComplete ? total : null;
      enrollment.grade = isComplete ? band!.grade : null;
      enrollment.gradePoint = isComplete ? band!.point : null;
      await enrollment.save({ session });
    }
    await logChanges(changes, session);
  });
}

/** Moves the results one step on, or back to draft. */
export async function changeStatus(user: CurrentUser, id: string, action: ResultAction): Promise<MarksheetDto> {
  if ((action === 'submit') !== (user.role === 'teacher')) throw forbidden();
  const { _id } = await requireSection(user, id);
  const { from, to } = RESULT_STEPS[action];

  await inTransaction(async (session) => {
    const section = await lockSection(_id, from, { $set: { resultStatus: to } }, session);
    if (!section) throw conflict('Somebody changed the status of these results. Reload the page');
    await logChanges(
      [
        {
          actor: user.id,
          action: 'results.status',
          section: _id,
          student: null,
          part: null,
          before: section.resultStatus,
          after: to,
        },
      ],
      session,
    );
    if (action === 'reopen') return;

    // Checked at every step, because a student can still join the section after the submit.
    const enrollments = await EnrollmentModel.find({ section: _id, status: 'enrolled' }, 'marks')
      .session(session)
      .lean();
    if (enrollments.length === 0) throw conflict('No students are registered in this section');
    const waiting = enrollments.filter((item) => scoresOf(item, section.markDistribution).includes(null)).length;
    if (waiting > 0) {
      const who = waiting === 1 ? '1 student has' : `${waiting} students have`;
      throw conflict(
        action === 'submit' ? `${who} empty marks` : `${who} empty marks. Reopen the results for the teacher`,
      );
    }
    if (action === 'publish') await supersedeChanged(_id, user.id, session);
  });
  return getMarksheet(user, id);
}

export async function listChanges(
  user: CurrentUser,
  id: string,
  query: { page: number; pageSize: number },
): Promise<Page<AuditEntryDto>> {
  const { _id: section } = await requireSection(user, id);
  return listAuditEntries({ section, action: { $in: ['marks.change', 'results.status'] } }, query);
}
