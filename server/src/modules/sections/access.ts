import type { Types } from 'mongoose';
import type { SectionName } from '@ums/shared';
import type { CurrentUser } from '../../middleware/auth';
import { forbidden, notFound } from '../../utils/errors';
import { SemesterModel } from '../academics/academics.models';
import { TeacherModel } from '../users/teacher.model';
import { SectionModel, type Section } from './section.model';

export interface NamedSection extends Omit<Section, 'course' | 'cohort'> {
  course: { _id: Types.ObjectId; code: string; title: string; credits: number };
  cohort: { _id: Types.ObjectId; label: string } | null;
}

export const sectionNameRefs = [
  { path: 'course', select: 'code title credits' },
  { path: 'cohort', select: 'label' },
];

export const toSectionName = (section: NamedSection): SectionName => ({
  id: section._id.toString(),
  name: `${section.course.code} ${section.label}`,
  courseTitle: section.course.title,
  cohort: section.cohort?.label ?? null,
});

export async function requireTeacherId(user: Types.ObjectId): Promise<Types.ObjectId> {
  const teacher = await TeacherModel.findOne({ user }, '_id').lean();
  if (!teacher) throw notFound('Teacher record');
  return teacher._id;
}

/** Loads a section for its own teacher. An admin can open every section. */
export async function requireSection(user: CurrentUser, id: string | Types.ObjectId): Promise<NamedSection> {
  const section = await SectionModel.findById(id).populate(sectionNameRefs).lean<NamedSection>();
  if (!section) throw notFound('Section');
  if (user.role === 'admin') return section;
  if (user.role !== 'teacher' || !section.teacher.equals(await requireTeacherId(user.id))) {
    throw forbidden('This is not your section');
  }
  return section;
}

/** Sections of the active semester: the own ones for a teacher, all of them for an admin. */
export async function findActiveSections(user: CurrentUser): Promise<NamedSection[]> {
  const semester = await SemesterModel.findOne({ isActive: true }, '_id').lean();
  if (!semester) return [];
  const own = user.role === 'admin' ? {} : { teacher: await requireTeacherId(user.id) };
  const sections = await SectionModel.find({ ...own, semester: semester._id, isArchived: false })
    .populate(sectionNameRefs)
    .lean<NamedSection[]>();
  return sections.sort((a, b) => a.course.code.localeCompare(b.course.code) || a.label.localeCompare(b.label));
}
