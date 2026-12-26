import type { ClientSession, Types } from 'mongoose';
import { examDates, examsOverlap, type ExamScheduleDto, type ExamTime } from '@ums/shared';
import { inTransaction } from '../../config/db';
import type { CurrentUser } from '../../middleware/auth';
import { AppError, conflict, invalidField, notFound } from '../../utils/errors';
import { RoomModel, SemesterModel, type Semester } from '../academics/academics.models';
import { findActiveSections, sectionNameRefs, toSectionName, type NamedSection } from '../sections/access';
import { SectionModel } from '../sections/section.model';
import { ExamModel, type Exam } from './exam.model';
import type { ExamInput } from './exams.schema';
import { countSharedStudents, countStudentClashes } from './studentClashes';

const datesOf = ({ startDate, endDate }: Semester) => examDates(startDate.toISOString(), endDate.toISOString());

/** The times and rooms of the given sections, by section ID. */
export async function findExams(sections: Types.ObjectId[]) {
  const exams = await ExamModel.find({ section: { $in: sections } })
    .populate('room', 'name')
    .lean<(Omit<Exam, 'room'> & { room: { _id: Types.ObjectId; name: string } })[]>();
  return new Map(exams.map((exam) => [exam.section.toString(), exam]));
}

export async function getSchedule(user: CurrentUser): Promise<ExamScheduleDto> {
  const [semester, sections, rooms] = await Promise.all([
    SemesterModel.findOne({ isActive: true }).lean<Semester>(),
    findActiveSections(user),
    RoomModel.find({ isArchived: false }).sort({ name: 1 }).lean(),
  ]);
  const exams = await findExams(sections.map((section) => section._id));
  const clashCounts = await countStudentClashes([...exams.values()]);
  return {
    semester: semester && { name: semester.name, ...datesOf(semester) },
    rooms: rooms.map((room) => ({ id: room._id.toString(), label: room.name, capacity: room.capacity })),
    sections: sections.map((section) => {
      const exam = exams.get(section._id.toString());
      return {
        section: toSectionName(section),
        capacity: section.capacity,
        clashCount: clashCounts.get(section._id.toString()) ?? 0,
        exam: exam
          ? {
              date: exam.date,
              start: exam.start,
              end: exam.end,
              room: { id: exam.room._id.toString(), label: exam.room.name },
            }
          : null,
      };
    }),
  };
}

const clash = (path: string, message: string) => new AppError(409, 'EXAM_CLASH', message, [{ path, message }]);

const whenOf = (exam: ExamTime & { section: NamedSection }) =>
  `${toSectionName(exam.section).name} from ${exam.start} to ${exam.end}`;

/** Refuses a time at which the room, the cohort or a registered student has another exam, and names that exam. */
async function checkClashes(
  section: NamedSection,
  time: ExamTime,
  room: { _id: Types.ObjectId; name: string },
  session: ClientSession,
) {
  const others = await ExamModel.find({ semester: section.semester, date: time.date, section: { $ne: section._id } })
    .populate({ path: 'section', populate: sectionNameRefs })
    .session(session)
    .lean<(Omit<Exam, 'section'> & { section: NamedSection })[]>();
  const parallel = others.filter((other) => !other.section.isArchived && examsOverlap(time, other));
  const roomClash = parallel.find((other) => other.room.equals(room._id));
  if (roomClash) throw clash('room', `${room.name} is taken by ${whenOf(roomClash)}`);

  // A registration also writes to its section. If one runs at this moment, MongoDB starts one of the two again.
  const ids = parallel.map((other) => other.section._id);
  await SectionModel.updateMany({ _id: { $in: [section._id, ...ids] } }, { $inc: { examRevision: 1 } }, { session });

  const affected = await countSharedStudents(section._id, ids, session);
  const students = affected === 1 ? '1 registered student' : `${affected} registered students`;
  const cohortClash = section.cohort && parallel.find((other) => other.section.cohort?._id.equals(section.cohort!._id));
  if (cohortClash) {
    const effect = affected > 0 ? `. ${students} would have two exams at once` : '';
    throw clash('start', `${section.cohort!.label} already has the exam of ${whenOf(cohortClash)}${effect}`);
  }
  if (affected > 0) {
    const names = parallel.map(whenOf).join(', ');
    throw clash('start', `${students} would have two exams at once. At this time there is also ${names}`);
  }
}

/** Sets or moves the exam of a section. */
export async function setExam(sectionId: string, { room: roomId, ...time }: ExamInput): Promise<void> {
  await inTransaction(async (session) => {
    const section = await SectionModel.findById(sectionId)
      .populate(sectionNameRefs)
      .session(session)
      .lean<NamedSection>();
    if (!section) throw notFound('Section');
    // Every change of the schedule touches the semester, so two parallel changes cannot miss each other.
    const semester = await SemesterModel.findOneAndUpdate(
      { _id: section.semester, isActive: true },
      { $inc: { examRevision: 1 } },
      { session, returnDocument: 'after' },
    ).lean<Semester>();
    if (!semester || section.isArchived) throw conflict('Only active sections of the active semester can have an exam');

    const { from, to } = datesOf(semester);
    if (time.date < from || time.date > to) throw invalidField('date', `Choose a date from ${from} to ${to}`);

    const room = await RoomModel.findOne({ _id: roomId, isArchived: false }).session(session).lean();
    if (!room) throw invalidField('room', 'Choose a room that is in use');
    if (room.capacity < section.capacity) {
      throw invalidField('room', `${room.name} has ${room.capacity} seats, but the section needs ${section.capacity}`);
    }
    await checkClashes(section, time, room, session);
    await ExamModel.updateOne(
      { section: section._id },
      { $set: { ...time, room: room._id, semester: semester._id } },
      { session, upsert: true, runValidators: true },
    );
  });
}

/** Takes the exam off the schedule. The section then shows "Not set yet". */
export async function removeExam(sectionId: string): Promise<void> {
  const { deletedCount } = await ExamModel.deleteOne({ section: sectionId });
  if (deletedCount === 0) throw notFound('Exam');
}
